import { isAppError } from '@/core/api/appError';
import { getJson, patchJson, postJson } from '@/core/api/client';
import { ENDPOINTS, providerEndpoints } from '@/core/api/endpoints';
import { invalid, record, list, text, uuid, optionalText } from '@/features/provider/api/validation';

const base = providerEndpoints.management;
export type Section = 'invitations' | 'associations';
export type Decision = 'accept' | 'decline' | 'cancel' | 'remind';
export type Status = 'ACTIVE' | 'SUSPENDED' | 'REMOVED';
export type Account = { id: string; email: string; admin: boolean };
export type Change =
  | { action: Decision; id: string }
  | { action: 'invite'; email: string; phone?: string; existing: boolean }
  | { action: 'status'; id: string; status: Status }
  | { action: 'sites'; id: string; siteIds: string[] }
  | { action: 'visibility'; id: string; visible: boolean; delegated: boolean };

export async function currentAccount(signal: AbortSignal): Promise<Account> {
  const a = record(await getJson(ENDPOINTS.MY_PROFILE, undefined, { signal }));
  if (!uuid(a.id) || !text(a.email)) return invalid();
  const admin = list(a.roles).some(r => r === 'CENTER_ADMIN' || r === 'Center Administrator');
  return { id: a.id, email: a.email, admin };
}
export const emailValid = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
export const phoneValid = (value: string) => /^\+?\d{7,15}$/.test(value);
export async function lookup(account: Account, value: string) {
  if (!account.admin || (!emailValid(value) && !phoneValid(value))) return invalid();
  const result = record(
    await getJson(base + 'lookup', {
      accountId: account.id,
      ...(emailValid(value) ? { email: value } : { phone: value }),
    }),
  );
  if (result.found === false) return null;
  const p = record(result.provider);
  if (result.found !== true || !text(p.email) || !emailValid(p.email)) return invalid();
  return { email: p.email, name: fullName(p) };
}
function fullName(p: Record<string, unknown>) {
  return [optionalText(p.firstName), optionalText(p.lastName)].filter(Boolean).join(' ');
}
// Centre-level assignments come back as a null site.
const ids = (v: unknown) => list(v).filter(id => id != null).map(id => (uuid(id) ? id : invalid()));
export async function getSites(account: Account, centerId: string, signal: AbortSignal) {
  if (!account.admin) return invalid();
  const result = record(await getJson(providerEndpoints.sites, { accountId: account.id }, { signal }));
  if (result.centerId !== centerId) return invalid();
  return list(result.items).map(item => {
    const site = record(item);
    if (!uuid(site.id) || site.centerId !== centerId || !text(site.name)) return invalid();
    return { id: site.id, name: site.name };
  });
}
function parseEntry(raw: unknown, section: Section, account: Account) {
  const r = record(raw);
  if (!uuid(r.id) || !uuid(r.centerId) || !text(r.status)) return invalid();
  const common = {
    id: r.id,
    centerId: r.centerId,
    center: optionalText(r.centerName),
    date: optionalText(r.createdAt).slice(0, 10),
  };
  if (section === 'invitations') {
    const status = r.status;
    if (
      status !== 'PENDING' &&
      status !== 'DECLINED' &&
      status !== 'CANCELLED' &&
      status !== 'ACCEPTED' &&
      status !== 'EXPIRED'
    )
      return invalid();
    if (r.direction !== 'CENTER_TO_PROVIDER' && r.direction !== 'PROVIDER_TO_CENTER') return invalid();
    const email = optionalText(r.providerEmail);
    const sender = r.invitedByAccountId === account.id;
    const recipient =
      r.direction === 'CENTER_TO_PROVIDER' && email.toLowerCase() === account.email.toLowerCase();
    if (!account.admin && !recipient && !sender) return invalid();
    const outgoing = sender || (!recipient && account.admin && r.direction === 'CENTER_TO_PROVIDER');
    const history = list(r.history ?? [])
      .map(item => {
        const h = record(item);
        return [optionalText(h.createdAt ?? h.occurredAt).slice(0, 10), [h.event, h.eventType, h.action, h.status, h.toStatus].find(text)]
          .filter(Boolean)
          .join(' · ');
      })
      .filter(Boolean);
    return {
      ...common,
      kind: 'invitations',
      status,
      email,
      outgoing,
      history,
      notes: optionalText(r.notes),
    } as const;
  }
  const status = r.status;
  if (
    !account.admin ||
    !uuid(r.providerId) ||
    (status !== 'ACTIVE' && status !== 'SUSPENDED' && status !== 'REMOVED')
  )
    return invalid();
  const p = record(
    r.provider ?? { firstName: r.providerFirstName, lastName: r.providerLastName, email: r.providerEmail },
  );
  if (p.id !== undefined && p.id !== r.providerId) return invalid();
  return {
    ...common,
    kind: 'associations',
    status,
    name: fullName(p) || optionalText(p.email),
    providerId: r.providerId,
    visible: r.publicVisibility,
    delegation: r.calendarDelegation,
    siteIds: r.siteIds == null ? null : ids(r.siteIds),
  } as const;
}
export type Entry = ReturnType<typeof parseEntry>;
export const pageSize = 10;
export async function entries(account: Account, section: Section, page: number, signal: AbortSignal) {
  if (section === 'associations' && !account.admin) return invalid();
  let response: unknown;
  try {
    response = await getJson(base + section, { accountId: account.id, page, limit: pageSize }, { signal });
  } catch (error) {
    // The list belongs to a centre. A doctor who runs none gets a 404.
    if (!account.admin && isAppError(error) && error.status === 404) return { total: 0, items: [] };
    throw error;
  }
  const data = record(response);
  if (typeof data.total !== 'number' || !Number.isSafeInteger(data.total) || data.total < 0) return invalid();
  return { total: data.total, items: list(data.items).map(item => parseEntry(item, section, account)) };
}
export async function entry(account: Account, section: Section, id: string, signal: AbortSignal) {
  if (!uuid(id) || (!account.admin && section === 'associations')) return invalid();
  const item = parseEntry(
    await getJson(base + section + '/' + id, { accountId: account.id }, { signal }),
    section,
    account,
  );
  return item.id === id ? item : invalid();
}
export async function change(account: Account, input: Change): Promise<void> {
  const accountId = account.id;
  if (!uuid(accountId)) return invalid();
  if (input.action === 'invite') {
    if (!account.admin || !emailValid(input.email) || (input.phone && !phoneValid(input.phone)))
      return invalid();
    await postJson(base + 'invitations', {
      accountId,
      direction: 'CENTER_TO_PROVIDER',
      invitationType: input.existing ? 'EXISTING' : 'NEW',
      providerEmail: input.email,
      ...(input.phone ? { providerPhone: input.phone } : {}),
    });
    return;
  }
  if (!uuid(input.id)) return invalid();
  const ending = '/' + input.id + '/' + input.action;
  if (input.action === 'status' || input.action === 'visibility' || input.action === 'sites') {
    if (!account.admin) return invalid();
    const body =
      input.action === 'status'
        ? { status: input.status }
        : input.action === 'sites'
          ? { siteIds: ids(input.siteIds) }
          : { publicVisibility: input.visible, calendarDelegation: input.delegated ? 'FRONT_DESK' : 'NONE' };
    await patchJson(base + 'associations' + ending, { accountId, ...body });
  } else await patchJson(base + 'invitations' + ending, { accountId });
}

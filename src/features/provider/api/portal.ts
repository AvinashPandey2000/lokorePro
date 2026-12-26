import { getJson, patchJson } from '@/core/api/client';
import { providerEndpoints } from '@/core/api/endpoints';

import { invalid, list, optionalText, record, text, uuid } from './validation';

export async function getPortalProfile(signal: AbortSignal) {
  const response = record(await getJson(providerEndpoints.me, undefined, { signal }));
  // Documented as `{ provider, associations }`, but dev2 returns one flat record
  // whose associations carry `associationId`.
  const provider = record(response.provider ?? response);
  if (
    !uuid(provider.id) ||
    !text(provider.firstName) ||
    !text(provider.lastName) ||
    !text(provider.email) ||
    (provider.status !== 'ACTIVE' && provider.status !== 'SUSPENDED')
  )
    return invalid();
  const associations = list(response.associations).map(item => {
    const row = record(item);
    const id = row.id ?? row.associationId;
    if (
      !uuid(id) ||
      !uuid(row.centerId) ||
      (row.providerId != null && row.providerId !== provider.id) ||
      (row.status !== 'ACTIVE' && row.status !== 'SUSPENDED' && row.status !== 'REMOVED')
    )
      return invalid();
    return {
      id,
      centerId: row.centerId,
      status: row.status,
      visible: typeof row.publicVisibility === 'boolean' ? row.publicVisibility : undefined,
      delegated: row.calendarDelegation === 'FRONT_DESK' ? true : row.calendarDelegation === 'NONE' ? false : undefined,
    };
  });
  return {
    name: provider.firstName + ' ' + provider.lastName,
    email: provider.email,
    countryId: uuid(provider.countryId) ? provider.countryId : undefined,
    providerTypeId: uuid(provider.providerTypeId) ? provider.providerTypeId : undefined,
    phone: [optionalText(provider.phoneCountryCode), optionalText(provider.phoneNumber)]
      .filter(Boolean)
      .join(' '),
    active: provider.status === 'ACTIVE',
    associations,
  };
}

export const permissions = [
  'autoApproveBookings',
  'canSeeCalendar',
  'canEditCalendar',
  'canBookAppointments',
  'canSeePatientRecords',
  'canPrescribe',
  'canConfigureServices',
  'canSeeBilling',
] as const;
export type Permission = (typeof permissions)[number];
export type Rights = Partial<Record<Permission, boolean>>;

function parseRights(raw: unknown, id: string): Rights {
  // Documented as `{ rights }`. Dev2 returns `{ settings }` with one record per
  // site, or the record itself. The centre-wide record has no site.
  const data = record(raw);
  const sites = data.settings === undefined ? [] : list(data.settings).map(record);
  const rights = record(sites.find(row => row.siteId == null) ?? sites[0] ?? data.rights ?? data);
  if (rights.associationId != null && rights.associationId !== id) return invalid();
  const result: Rights = {};
  for (const key of permissions) {
    const value = rights[key];
    if (typeof value === 'boolean') result[key] = value;
  }
  return Object.keys(result).length ? result : invalid();
}
export async function getRights(id: string, signal: AbortSignal): Promise<Rights> {
  if (!uuid(id)) return invalid();
  const response = record(await getJson(providerEndpoints.settings(id), undefined, { signal }));
  // No record saved yet: this route then knows the defaults the server applies.
  const unset = Array.isArray(response.settings) && !response.settings.length;
  return parseRights(
    unset ? await getJson(providerEndpoints.association(id) + '/rights', undefined, { signal }) : response,
    id,
  );
}
export async function updateRights(id: string, changes: Rights): Promise<Rights> {
  const payload: Rights = {};
  for (const key of permissions) if (typeof changes[key] === 'boolean') payload[key] = changes[key];
  if (!uuid(id) || !Object.keys(payload).length) return invalid();
  const saved = parseRights(await patchJson(providerEndpoints.settings(id), payload), id);
  if (permissions.some(key => payload[key] !== undefined && saved[key] !== payload[key])) return invalid();
  return saved;
}

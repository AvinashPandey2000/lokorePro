import { amount as numeric, calendarDate, collection, invalid, list, optionalText, record, text, uuid } from '@/features/provider/api/validation';
import { isAppError } from '@/core/api/appError';
import { getJson, patchJson, postJson } from '@/core/api/client';
import { providerEndpoints } from '@/core/api/endpoints';

export { uuid } from '@/features/provider/api/validation';
export type Mode = 'f2f' | 'tel' | 'dom';
export type Transition = 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type Status = Transition | 'pending' | 'to_approve' | 'rescheduled';
export interface Center {
  centerId: string;
  centerName: string;
  associationId: string;
  pendingApprovalToday: number;
  totalToday: number;
}
export interface Service {
  id: string;
  name: string;
  minutes: number;
  price: number | null;
  currency: string;
}
export interface Slot {
  time: string;
  /** Already taken, but still open to overbooking under the centre's daily cap. */
  extra: boolean;
  associationId?: string;
}
export interface Timing {
  appointmentDate: string;
  startTime: string;
  durationMinutes: number;
  consultationMode: Mode;
}
export interface Visit extends Timing {
  id: string;
  centerId: string;
  patientId: string;
  patientName: string;
  patientDateOfBirth?: string;
  familyMemberName?: string | null;
  familyMemberId?: string | null;
  status: Status;
  serviceId?: string | null;
  serviceName?: string | null;
  reference: string;
  notes: string;
  paymentTiming: 'pre' | 'post' | null;
  history?: { id: string; event: string; createdAt: string }[];
  siteId?: string | null;
}
export type Write =
  | {
      kind: 'book';
      patientId: string;
      serviceId: string;
      timing: Timing;
      amount?: number;
      associationId?: string;
      isOverbooked?: boolean;
      paymentTiming?: 'pre' | 'post';
      notes?: string;
    }
  | { kind: 'move'; id: string; timing: Timing }
  | { kind: 'details'; id: string; changes: { notes?: string | null; paymentTiming?: 'pre' | 'post' | null } }
  | { kind: 'status'; id: string; status: Transition };

const mode = (value: unknown): value is Mode => value === 'f2f' || value === 'tel' || value === 'dom';
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : invalid();
const path = (center: string) => (uuid(center) ? providerEndpoints.center(center) : invalid());
const statuses: Status[] = [
  'pending',
  'confirmed',
  'to_approve',
  'rescheduled',
  'no_show',
  'completed',
  'cancelled',
];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export function parseVisit(raw: unknown, center: string): Visit {
  const r = record(raw);
  const status = statuses.find(s => s === r.status);
  if (
    !status ||
    !uuid(r.id) ||
    r.centerId !== center ||
    !uuid(r.patientId) ||
    !mode(r.consultationMode) ||
    !text(r.startTime) ||
    !timePattern.test(r.startTime) ||
    count(r.durationMinutes) < 1
  )
    return invalid();
  return {
    id: r.id,
    centerId: center,
    patientId: r.patientId,
    status,
    appointmentDate: calendarDate(r.appointmentDate),
    startTime: r.startTime.slice(0, 5),
    durationMinutes: count(r.durationMinutes),
    consultationMode: r.consultationMode,
    patientName: text(r.patientName) ? r.patientName : '—',
    patientDateOfBirth: text(r.patientDateOfBirth) ? r.patientDateOfBirth.slice(0, 10) : undefined,
    notes: optionalText(r.notes),
    paymentTiming: r.paymentTiming === 'pre' || r.paymentTiming === 'post' ? r.paymentTiming : null,
    reference: text(r.reference) ? r.reference : '',
    familyMemberId: text(r.familyMemberId) ? r.familyMemberId : null,
    familyMemberName: text(r.familyMemberName) ? r.familyMemberName : null,
    serviceId: uuid(r.serviceId) ? r.serviceId : null,
    siteId: uuid(r.siteId) ? r.siteId : null,
    serviceName: text(r.serviceName) ? r.serviceName : null,
  };
}

export const getCenters = async (signal: AbortSignal): Promise<Center[]> =>
  collection(await getJson(providerEndpoints.centers, undefined, { signal })).map(item => {
    const r = record(item);
    if (!uuid(r.centerId) || !uuid(r.associationId) || !text(r.centerName)) return invalid();
    return {
      centerId: r.centerId,
      centerName: r.centerName,
      associationId: r.associationId,
      pendingApprovalToday: count(r.pendingApprovalToday),
      totalToday: count(r.totalToday),
    };
  });
export interface CenterPatient {
  id: string;
  name: string;
  phone: string;
  dateOfBirth?: string;
}
/** The centre directory. The API restricts it to the centre's own administrator. */
export async function searchCenterPatients(
  center: string,
  accountId: string,
  search: string,
  signal: AbortSignal,
): Promise<CenterPatient[]> {
  return (await getPatientPage(center, accountId, search, 1, signal)).items;
}

function parseCenterPatient(item: unknown, center: string): CenterPatient {
  const row = record(item);
  if (!uuid(row.id) || row.centerId !== center) return invalid();
  const name = [optionalText(row.firstName), optionalText(row.lastName)].filter(Boolean).join(' ');
  return {
    id: row.id,
    name: optionalText(row.fullName) || name || '—',
    phone: optionalText(row.phoneE164),
    dateOfBirth: text(row.dateOfBirth) ? row.dateOfBirth.slice(0, 10) : undefined,
  };
}

export async function getPatientPage(
  center: string, accountId: string, search: string, page: number, signal: AbortSignal,
): Promise<{ items: CenterPatient[]; next?: number }> {
  if (!uuid(center) || !uuid(accountId)) return invalid();
  const term = search.trim().slice(0, 100);
  if (uuid(term)) {
    const id = term.toLowerCase();
    try {
      const data = await getJson(providerEndpoints.centerPatients(center) + '/' + id, { accountId }, { signal });
      const patient = parseCenterPatient(data, center);
      if (patient.id !== id) return invalid();
      return { items: [patient] };
    } catch (error) {
      if (isAppError(error) && error.status === 404) return { items: [] };
      throw error;
    }
  }
  const params = { accountId, search: term || undefined, limit: 50, ...(page > 1 ? { page } : {}) };
  const data = record(await getJson(providerEndpoints.centerPatients(center), params, { signal }));
  const items = list(data.items).map(item => parseCenterPatient(item, center));
  const more = typeof data.totalPages === 'number' ? page < data.totalPages :
    typeof data.total === 'number' ? page * params.limit < data.total : items.length === params.limit;
  return { items, next: items.length && more ? page + 1 : undefined };
}
export const pageSize = 12;
export async function getVisits(
  center: string,
  filters: { date?: string; dateFrom?: string; patientId?: string; offset: number; status?: Status },
  signal: AbortSignal,
  limit = pageSize,
) {
  if (filters.patientId !== undefined && !uuid(filters.patientId)) return invalid();
  const r = record(
    await getJson(path(center) + '/appointments', { ...filters, limit }, { signal }),
  );
  const items = list(r.items).map(item => parseVisit(item, center));
  if (filters.patientId && items.some(item => item.patientId !== filters.patientId)) return invalid();
  return { items, total: count(r.total) };
}
export async function getVisit(center: string, id: string, signal: AbortSignal) {
  if (!uuid(id)) return invalid();
  const result = record(await getJson(path(center) + '/appointments/' + id, undefined, { signal }));
  // Documented as `{ appointment, history }`, but dev2 returns one flat record.
  const visit = parseVisit(result.appointment ?? result, center);
  if (visit.id !== id) return invalid();
  const history = list(result.history ?? []).map(item => {
    const row = record(item);
    if (
      !uuid(row.id) ||
      !text(row.event) ||
      !text(row.createdAt) ||
      !Number.isFinite(Date.parse(row.createdAt))
    )
      return invalid();
    return { id: row.id, event: row.event, createdAt: row.createdAt };
  });
  return { ...visit, history };
}
export async function getServices(center: string, signal: AbortSignal, siteId?: string) {
  const r = record(await getJson(path(center) + '/booking-services', { siteId }, { signal }));
  const services = list(r.services).map((item): Service => {
    const s = record(item);
    if (!uuid(s.id) || !text(s.name) || count(s.minutes) < 5) return invalid();
    return {
      id: s.id,
      name: s.name,
      minutes: count(s.minutes),
      price: numeric(s.price),
      currency: text(s.currency) ? s.currency : 'XOF',
    };
  });
  return { services, modes: list(r.consultationModes).filter(mode) };
}
export function slotTime(hour: unknown): string {
  if (typeof hour !== 'number' || !Number.isFinite(hour) || hour < 0 || Math.round(hour * 60) >= 1440)
    return invalid();
  const mins = Math.round(hour * 60);
  return [Math.floor(mins / 60), mins % 60].map(n => String(n).padStart(2, '0')).join(':');
}
export async function getSlots(
  center: string,
  date: string,
  serviceId: string,
  signal: AbortSignal,
  siteId?: string,
): Promise<Slot[]> {
  const result = await getJson(path(center) + '/booking-slots', { date, serviceId, siteId }, { signal });
  const slots = new Map<string, Slot>();
  for (const item of collection(result)) {
    const row = record(item);
    const slot: Slot = {
      time: slotTime(row.hour),
      extra: row.extra === true,
      ...(uuid(row.associationId) ? { associationId: row.associationId } : {}),
    };
    // A free slot wins over an overbooking slot at the same time.
    if (!slots.has(slot.time) || !slot.extra) slots.set(slot.time, slot);
  }
  return [...slots.values()];
}
export async function saveVisit(center: string, write: Write, original?: Visit): Promise<Visit> {
  const url = path(center) + '/appointments';
  if (write.kind === 'move' || write.kind === 'book') {
    const timing = write.timing;
    if (
      !mode(timing.consultationMode) ||
      !datePattern.test(timing.appointmentDate) ||
      !timePattern.test(timing.startTime) ||
      count(timing.durationMinutes) < 5
    )
      return invalid();
  }
  if (write.kind === 'book') {
    const { patientId, serviceId, timing, amount, associationId, isOverbooked = false, paymentTiming } = write;
    const notes = write.notes?.trim();
    if (!uuid(patientId) || !uuid(serviceId) || (notes?.length ?? 0) > 2000) return invalid();
    const payload = {
      patientId,
      serviceId,
      ...timing,
      isOverbooked,
      ...(amount === undefined ? {} : { amount }),
      ...(associationId ? { associationId } : {}),
      ...(paymentTiming ? { paymentTiming } : {}),
      ...(notes ? { notes } : {}),
    };
    const saved = parseVisit(await postJson(url, payload), center);
    return saved.patientId === patientId ? saved : invalid();
  }
  if (!uuid(write.id)) return invalid();
  if (
    write.kind === 'details' &&
    (!Object.keys(write.changes).length || (write.changes.notes?.length ?? 0) > 2000)
  )
    return invalid();
  const payload =
    write.kind === 'details'
      ? write.changes
      : write.kind === 'move'
        ? { status: 'rescheduled', ...write.timing }
        : { status: write.status };
  const saved = parseVisit(await patchJson(url + '/' + write.id, payload), center);
  if (saved.id !== write.id || (write.kind === 'status' && saved.status !== write.status)) return invalid();
  // The reschedule PATCH can omit display names included in the appointment detail.
  if (write.kind === 'move' && original) {
    if (original.centerId !== center || original.id !== saved.id || original.patientId !== saved.patientId)
      return invalid();
    if (saved.familyMemberId && saved.familyMemberId !== original.familyMemberId) return invalid();
    if (saved.patientName === '—') saved.patientName = original.patientName;
    saved.familyMemberId ??= original.familyMemberId;
    saved.familyMemberName ??= original.familyMemberName;
    if (!saved.reference) saved.reference = original.reference;
  }
  return saved;
}

// Pages are not guaranteed to be chronological. Never present a partial list as the next visit.
export async function getDayVisits(center: string, date: string, signal: AbortSignal): Promise<Visit[]> {
  const rows: Visit[] = [];
  let total: number;
  do {
    const page = await getVisits(center, { date, offset: rows.length }, signal);
    total = page.total;
    if (!page.items.length && rows.length < total) return invalid();
    rows.push(...page.items);
  } while (rows.length < total);
  return rows.filter(row => row.appointmentDate === date &&
    (row.status === 'confirmed' || row.status === 'rescheduled'))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

import { deleteJson, getJson, patchJson, postJson } from '@/core/api/client';
import { providerEndpoints } from '@/core/api/endpoints';
import type { Mode } from '@/features/appointments/api/providerService';
import { permissions } from '@/features/provider/api/portal';
import { calendarDate as day, invalid, list, optionalText, record, text, uuid } from '@/features/provider/api/validation';
import { daysInMonth } from '@/utils/dateOfBirth';
import { calendarParts, validTimeRange } from '@/utils/dateTime';

// A provider's weekly hours, absences, services and rights at one centre:
// /loktore-centerprovider/api/v1/providers/associations/{id}/…

/** The provider's association and the signed-in account making the change. */
export interface Scope {
  associationId: string;
  accountId: string;
}
export interface Period {
  id: string;
  siteId: string | null;
  /** 0 = Sunday … 6 = Saturday, as the API counts. */
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  modes: Mode[];
}
export type PeriodInput = Omit<Period, 'id' | 'siteId'>;
export interface Absence {
  id: string;
  dateFrom: string;
  dateTo: string;
  allDay: boolean;
  timeFrom: string | null;
  timeTo: string | null;
}
export type AbsenceInput = Omit<Absence, 'id'>;
export interface CatalogueService {
  id: string;
  nameFr: string;
  nameEn: string;
  family: { nameFr: string; nameEn: string } | null;
  assigned: boolean;
}
export const associationRights = [
  ...permissions,
  'fdCanSeeCalendar',
  'fdCanEditCalendar',
  'fdCanBookAppointments',
] as const;
export type AssociationRight = (typeof associationRights)[number];
export type AssociationRights = Partial<Record<AssociationRight, boolean>>;

const path = ({ associationId, accountId }: Scope, suffix: string) =>
  uuid(associationId) && uuid(accountId)
    ? providerEndpoints.association(associationId) + suffix
    : invalid();
const childPath = (scope: Scope, collection: string, id: string) =>
  uuid(id) ? path(scope, collection + '/' + id) : invalid();

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (value: string) => {
  const { year, month, day } = calendarParts(value);
  return datePattern.test(value) && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
};
const isMode = (value: unknown): value is Mode => value === 'f2f' || value === 'tel' || value === 'dom';
/** Times arrive with seconds. */
const time = (value: unknown): string => (text(value) ? value.slice(0, 5) : invalid());
const optional = <T>(value: unknown, read: (value: unknown) => T): T | null =>
  value == null || value === '' ? null : read(value);

function parsePeriod(raw: unknown): Period {
  const row = record(raw);
  const { dayOfWeek } = row;
  if (!uuid(row.id) || typeof dayOfWeek !== 'number' || !Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)
    return invalid();
  return {
    id: row.id,
    siteId: uuid(row.siteId) ? row.siteId : null,
    dayOfWeek,
    startTime: time(row.startTime),
    endTime: time(row.endTime),
    effectiveFrom: optional(row.effectiveFrom, day),
    effectiveTo: optional(row.effectiveTo, day),
    modes: Array.isArray(row.modes) ? row.modes.filter(isMode) : [],
  };
}
export async function getPeriods(scope: Scope, signal: AbortSignal): Promise<Period[]> {
  const { accountId } = scope;
  const data = record(await getJson(path(scope, '/availability'), { accountId }, { signal }));
  return list(data.items).map(parsePeriod);
}
export const validPeriod = (input: PeriodInput): boolean =>
  Number.isInteger(input.dayOfWeek) &&
  input.dayOfWeek >= 0 &&
  input.dayOfWeek <= 6 &&
  validTimeRange(input.startTime, input.endTime) &&
  [input.effectiveFrom, input.effectiveTo].every(date => date === null || validDate(date)) &&
  (!input.effectiveFrom || !input.effectiveTo || input.effectiveFrom <= input.effectiveTo);

// `modes` is missing from the published request schema, but the same endpoint
// documents MODE_NOT_ALLOWED and the web portal sends it. Booking derives its
// consultation modes from these periods.
export async function createPeriod(scope: Scope, input: PeriodInput): Promise<void> {
  if (!validPeriod(input) || !input.modes.length) return invalid();
  await postJson(path(scope, '/availability'), {
    accountId: scope.accountId,
    siteId: null,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    ...(input.effectiveFrom ? { effectiveFrom: input.effectiveFrom } : {}),
    ...(input.effectiveTo ? { effectiveTo: input.effectiveTo } : {}),
    modes: input.modes,
  });
}
export async function updatePeriod(scope: Scope, previous: Period, input: PeriodInput): Promise<void> {
  if (!validPeriod(input)) return invalid();
  const changes: Partial<PeriodInput> = {};
  if (input.dayOfWeek !== previous.dayOfWeek) changes.dayOfWeek = input.dayOfWeek;
  if (input.startTime !== previous.startTime) changes.startTime = input.startTime;
  if (input.endTime !== previous.endTime) changes.endTime = input.endTime;
  if (input.effectiveFrom !== previous.effectiveFrom) changes.effectiveFrom = input.effectiveFrom;
  if (input.effectiveTo !== previous.effectiveTo) changes.effectiveTo = input.effectiveTo;
  if ([...input.modes].sort().join() !== [...previous.modes].sort().join()) {
    if (!input.modes.length) return invalid();
    changes.modes = input.modes;
  }
  if (!Object.keys(changes).length) return;
  await patchJson(childPath(scope, '/availability', previous.id), changes);
}
export async function deletePeriod(scope: Scope, id: string): Promise<void> {
  await deleteJson(childPath(scope, '/availability', id));
}

export async function getAbsences(scope: Scope, signal: AbortSignal): Promise<Absence[]> {
  const data = record(await getJson(path(scope, '/absences'), undefined, { signal }));
  return list(data.items).map(raw => {
    const row = record(raw);
    if (!uuid(row.id) || typeof row.allDay !== 'boolean') return invalid();
    return {
      id: row.id,
      dateFrom: day(row.dateFrom),
      dateTo: day(row.dateTo),
      allDay: row.allDay,
      timeFrom: optional(row.timeFrom, time),
      timeTo: optional(row.timeTo, time),
    };
  });
}
export const validAbsence = (input: AbsenceInput): boolean =>
  validDate(input.dateFrom) &&
  validDate(input.dateTo) &&
  input.dateFrom <= input.dateTo &&
  (input.allDay || validTimeRange(input.timeFrom ?? '', input.timeTo ?? ''));

export async function saveAbsence(scope: Scope, input: AbsenceInput, id?: string): Promise<void> {
  if (!validAbsence(input)) return invalid();
  const { dateFrom, dateTo, allDay } = input;
  const body = {
    accountId: scope.accountId,
    dateFrom,
    dateTo,
    allDay,
    timeFrom: allDay ? null : input.timeFrom,
    timeTo: allDay ? null : input.timeTo,
  };
  if (id === undefined) await postJson(path(scope, '/absences'), body);
  else await patchJson(childPath(scope, '/absences', id), body);
}
export async function deleteAbsence(scope: Scope, id: string): Promise<void> {
  await deleteJson(childPath(scope, '/absences', id));
}

/** The centre's catalogue, marked with what this provider performs. */
export async function getAssociationServices(scope: Scope, signal: AbortSignal): Promise<CatalogueService[]> {
  const { accountId } = scope;
  const [catalogue, performed] = await Promise.all([
    getJson(path(scope, '/services/catalogue'), undefined, { signal }).then(record),
    getJson(path(scope, '/services'), { accountId }, { signal }).then(record),
  ]);
  const assigned = new Set(
    list(performed.items).map(raw => {
      const { serviceId } = record(raw);
      return uuid(serviceId) ? serviceId : invalid();
    }),
  );
  const names = (row: Record<string, unknown>) => {
    const nameFr = optionalText(row.nameFr);
    const nameEn = optionalText(row.nameEn);
    return { nameFr: nameFr || nameEn, nameEn: nameEn || nameFr };
  };
  const families = new Map(list(catalogue.families).map(record).map(row => [row.id, names(row)]));
  return list(catalogue.services).map(raw => {
    const row = record(raw);
    if (!uuid(row.id)) return invalid();
    return { id: row.id, ...names(row), family: families.get(row.familyId) ?? null, assigned: assigned.has(row.id) };
  });
}
export async function assignServices(scope: Scope, serviceIds: string[]): Promise<void> {
  if (!serviceIds.length || !serviceIds.every(uuid)) return invalid();
  await postJson(path(scope, '/services'), { accountId: scope.accountId, siteId: null, serviceIds });
}
export async function removeService(scope: Scope, serviceId: string): Promise<void> {
  await deleteJson(childPath(scope, '/services', serviceId));
}

export async function getAssociationRights(scope: Scope, signal: AbortSignal): Promise<AssociationRights> {
  const data = record(await getJson(path(scope, '/rights'), undefined, { signal }));
  // Documented as `{ rights }`, but the gateway returns the record itself.
  const row = data.rights === undefined ? data : record(data.rights);
  const rights: AssociationRights = {};
  for (const key of associationRights) {
    const value = row[key];
    if (typeof value === 'boolean') rights[key] = value;
  }
  return Object.keys(rights).length ? rights : invalid();
}
export async function updateAssociationRights(scope: Scope, changes: AssociationRights): Promise<void> {
  const body: AssociationRights = {};
  for (const key of associationRights) if (typeof changes[key] === 'boolean') body[key] = changes[key];
  if (!Object.keys(body).length) return invalid();
  await patchJson(path(scope, '/rights'), { accountId: scope.accountId, ...body });
}

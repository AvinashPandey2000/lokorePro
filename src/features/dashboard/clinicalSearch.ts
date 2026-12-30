import { useInfiniteQuery } from '@tanstack/react-query';

import { appointmentKeys } from '@/features/appointments/api/appointmentsService';
import { getPatientPage, getVisits } from '@/features/appointments/api/providerService';
import type { CenterPatient, Visit } from '@/features/appointments/api/providerService';
import { invalid } from '@/features/provider/api/validation';

export const normalizeSearch = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');

export function directoryTerm(term: string): string {
  return /^\+?[\d ().-]+$/.test(term) ? term.replace(/[^+\d]/g, '') : term;
}

export type SearchVisit = Pick<
  Visit,
  | 'id'
  | 'patientId'
  | 'patientName'
  | 'patientDateOfBirth'
  | 'familyMemberId'
  | 'familyMemberName'
  | 'appointmentDate'
  | 'startTime'
  | 'status'
  | 'reference'
>;

export function findMatches(
  visits: readonly SearchVisit[],
  directory: readonly CenterPatient[],
  term: string,
  upcoming: boolean,
  day: string,
  time: string,
) {
  const patients = new Map(directory.map(row => [row.id, row]));
  const matches = new Map<string, SearchVisit>();
  const query = normalizeSearch(term);
  for (const visit of visits) {
    if (upcoming) {
      if (
        ['completed', 'cancelled', 'no_show'].includes(visit.status) ||
        visit.appointmentDate < day ||
        (visit.appointmentDate === day && visit.startTime < time)
      )
        continue;
    } else if (query) {
      const primary = !visit.familyMemberId && !visit.familyMemberName;
      const byPatient =
        normalizeSearch(visit.patientName).includes(query) || visit.patientId.toLowerCase().includes(query);
      if (primary && byPatient && !patients.has(visit.patientId)) {
        patients.set(visit.patientId, { id: visit.patientId, name: visit.patientName, phone: '' });
      }
      if (
        !byPatient &&
        !patients.has(visit.patientId) &&
        !normalizeSearch(visit.familyMemberName ?? '').includes(query) &&
        !normalizeSearch(visit.reference).includes(query)
      )
        continue;
    }
    matches.set(visit.id, visit);
  }
  const appointments = [...matches.values()];
  if (upcoming)
    appointments.sort((a, b) =>
      (a.appointmentDate + a.startTime).localeCompare(b.appointmentDate + b.startTime),
    );
  return { patients: [...patients.values()], appointments };
}

const root = [...appointmentKeys.all, 'provider', 'search'];

// The provider endpoint accepts patientId and dateFrom, but no free-text filter.
// Reuse the same authorised pages while the doctor edits a name or reference.
export function useSearchVisits(center: string, patientId?: string, dateFrom?: string) {
  return useInfiniteQuery({
    queryKey: [...root, center, 'visits', patientId, dateFrom],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const page = await getVisits(
        center,
        {
          offset: pageParam,
          ...(patientId ? { patientId } : {}),
          ...(dateFrom ? { dateFrom } : {}),
        },
        signal,
        50,
      );
      if (!page.items.length && pageParam < page.total) return invalid();
      const items: SearchVisit[] = page.items.map(v => ({
        id: v.id,
        patientId: v.patientId,
        patientName: v.patientName,
        patientDateOfBirth: v.patientDateOfBirth,
        familyMemberId: v.familyMemberId,
        familyMemberName: v.familyMemberName,
        reference: v.reference,
        status: v.status,
        appointmentDate: v.appointmentDate,
        startTime: v.startTime,
      }));
      const next = pageParam + items.length;
      return { items, next: next < page.total ? next : undefined };
    },
    getNextPageParam: page => page.next,
    gcTime: 0,
    staleTime: 15000,
  });
}

export function useSearchDirectory(center: string, accountId: string | undefined, search: string) {
  const term = directoryTerm(search);
  return useInfiniteQuery({
    queryKey: [...root, center, 'directory', accountId, term],
    enabled: !!accountId && term.length >= 2,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => getPatientPage(center, accountId ?? '', term, pageParam, signal),
    getNextPageParam: page => page.next,
    gcTime: 0,
  });
}

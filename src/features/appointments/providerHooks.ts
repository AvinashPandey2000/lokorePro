import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { appointmentKeys } from './api/appointmentsService';
import {
  getCenters,
  getDayVisits,
  getServices,
  getSlots,
  getVisit,
  getVisits,
  saveVisit,
  getPatientPage,
  uuid,
} from './api/providerService';
import type { Status, Visit, Write } from './api/providerService';

const root = [...appointmentKeys.all, 'provider'];
const detail = (center: string, id: string) => [...root, center, 'detail', id];
export const useCenters = () =>
  useQuery({ queryKey: [...root, 'centers'], queryFn: ({ signal }) => getCenters(signal), staleTime: 30000 });
export const useDayVisits = (center: string, date: string, focused: boolean) =>
  useQuery({
    queryKey: [...root, center, 'day', date],
    queryFn: ({ signal }) => getDayVisits(center, date, signal),
    staleTime: 30000,
    enabled: focused,
    refetchInterval: 120000,
  });
export const useVisits = (center: string, filters: { date?: string; offset: number; status?: Status }) =>
  useQuery({
    queryKey: [...root, center, 'visits', filters],
    queryFn: ({ signal }) => getVisits(center, filters, signal),
    staleTime: 15000,
  });
export const useVisit = (center: string, id: string) =>
  useQuery({
    queryKey: detail(center, id),
    queryFn: ({ signal }) => getVisit(center, id, signal),
    enabled: uuid(center) && uuid(id),
    staleTime: 0,
  });
export const useCenterPatients = (center: string, accountId: string | undefined, search: string) =>
  useInfiniteQuery({
    queryKey: [...root, center, 'patients', accountId, search],
    initialPageParam: 1,
    queryFn: ({ signal, pageParam }) => getPatientPage(center, accountId ?? '', search, pageParam, signal),
    getNextPageParam: page => page.next,
    enabled: !!accountId,
    gcTime: 0,
  });
export const useServices = (center: string, site?: string) =>
  useQuery({
    queryKey: [...root, center, 'services', site],
    queryFn: ({ signal }) => getServices(center, signal, site),
  });
export const useSlots = (center: string, date: string, service: string, site?: string) =>
  useQuery({
    queryKey: [...root, center, 'slots', date, service, site],
    queryFn: ({ signal }) => getSlots(center, date, service, signal, site),
    enabled: uuid(service),
    staleTime: 0,
  });
export function useSaveVisit(center: string, original?: Visit) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: Write) => saveVisit(center, write, original),
    retry: false,
    onMutate: () => client.getQueryCache().find({ queryKey: [...root, 'centers'] }),
    onSettled: async (saved, _error, _write, sessionQuery) => {
      // Do not repopulate the cache after the signed-in subtree was removed.
      if (!sessionQuery || sessionQuery !== client.getQueryCache().find({ queryKey: [...root, 'centers'] }))
        return;
      if (saved) client.setQueryData(detail(center, saved.id), saved);
      await client.invalidateQueries({ queryKey: root });
    },
  });
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentKeys } from '@/features/appointments/api/appointmentsService';
import { providerKeys } from '@/features/provider/api/providerService';
import { invitationKeys } from './api/invitationsService';
import { currentAccount, entries, entry, change, lookup, getSites } from './api/management';
import type { Section, Change, Account } from './api/management';

const accountKey = [...invitationKeys.all, 'account'];
const root = [...invitationKeys.all, 'management'];
export const useAccount = () =>
  useQuery({ queryKey: accountKey, queryFn: ({ signal }) => currentAccount(signal) });
export const useEntries = (a: Account, section: Section, page: number) =>
  useQuery({
    queryKey: [...root, a.id, section, page],
    queryFn: ({ signal }) => entries(a, section, page, signal),
  });
export const useEntry = (a: Account, section: Section, id: string) =>
  useQuery({
    queryKey: [...root, a.id, section, id],
    queryFn: ({ signal }) => entry(a, section, id, signal),
    staleTime: 0,
  });
export const useSites = (a: Account, centerId: string) =>
  useQuery({
    queryKey: [...root, a.id, 'sites', centerId],
    queryFn: ({ signal }) => getSites(a, centerId, signal),
  });
export const useLookup = (a: Account) =>
  useMutation({ mutationFn: (value: string) => lookup(a, value), retry: false, gcTime: 0 });
export function useChange(a: Account) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Change) => change(a, input),
    retry: false,
    gcTime: 0,
    onMutate: () => client.getQueryCache().find({ queryKey: accountKey }),
    onSuccess: async (_, input, session) => {
      if (!session || session !== client.getQueryCache().find({ queryKey: accountKey })) return;

      if (['accept', 'status', 'sites', 'visibility'].includes(input.action)) {
        await Promise.all(
          [appointmentKeys.all, providerKeys.all].map(queryKey => client.invalidateQueries({ queryKey })),
        );
      }
      await client.invalidateQueries({ queryKey: root });
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { centerSelected } from '@/core/store/sessionSlice';
import { useCenters } from '@/features/appointments/providerHooks';

import { providerKeys } from './api/providerService';
import { getPortalProfile, getRights, updateRights } from './api/portal';
import type { Rights } from './api/portal';

export const usePortalProfile = (enabled = true) =>
  useQuery({
    queryKey: [...providerKeys.all, 'me'],
    queryFn: ({ signal }) => getPortalProfile(signal),
    enabled,
  });
export function useActiveCenter() {
  const centers = useCenters();
  const selected = useAppSelector(state => state.session.selectedCenterId);
  const dispatch = useAppDispatch();
  const active = centers.data?.find(row => row.centerId === selected) ?? centers.data?.[0];
  const select = (id: string) => {
    if (centers.data?.some(row => row.centerId === id)) dispatch(centerSelected(id));
  };
  return { centers, active, select };
}
const settingsKey = (id: string) => [...providerKeys.all, 'settings', id];
export const useRights = (id: string) =>
  useQuery({ queryKey: settingsKey(id), queryFn: ({ signal }) => getRights(id, signal) });
export function useUpdateRights(id: string) {
  const client = useQueryClient();
  const queryKey = settingsKey(id);
  return useMutation({
    mutationFn: (changes: Rights) => updateRights(id, changes),
    retry: false,
    onMutate: () => client.getQueryCache().find({ queryKey }),
    onSuccess: async (data, _, entry) => {
      if (!entry || entry !== client.getQueryCache().find({ queryKey })) return;
      await client.cancelQueries({ queryKey });
      if (entry === client.getQueryCache().find({ queryKey })) client.setQueryData<Rights>(queryKey, current => ({ ...current, ...data }));
    },
  });
}

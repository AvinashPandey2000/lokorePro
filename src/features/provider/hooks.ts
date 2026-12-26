import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { env } from '@/core/config/env';
import { usePortalProfile } from './portalHooks';
import { useAppDispatch, useAppSelector, selectAvailable } from '@/core/store/hooks';
import { availabilityChanged, availabilityToggled } from '@/core/store/availabilitySlice';

import {
  getProviderIdentity,
  getProviderProfile,
  providerKeys,
  updateProviderProfile,
} from './api/providerService';

/** Identity rarely changes within a session. */
const IDENTITY_STALE_MS = 30 * 60_000;

export function useProviderIdentity() {
  const live = env.authMode === 'live';
  const profile = usePortalProfile(live);
  const mock = useQuery({
    queryKey: providerKeys.identity(),
    queryFn: getProviderIdentity,
    staleTime: IDENTITY_STALE_MS,
    enabled: !live,
  });
  if (!live) return mock;
  const person = profile.data;
  return {
    ...profile,
    data: person
      ? {
          userName: person.name,
          userMail: person.email,
          initials: person.name
            .split(' ')
            .map(part => part[0])
            .join('')
            .slice(0, 2),
          specialty: ['Professionnel de santé', 'Healthcare professional'] as const,
          councilId: '',
          orgLabel: '',
          sitesLabel: ['', ''] as const,
        }
      : undefined,
  };
}

export const useProviderProfile = () =>
  useQuery({ queryKey: providerKeys.profile(), queryFn: getProviderProfile });

export const useUpdateProviderProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProviderProfile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: providerKeys.profile() }),
  });
};

/** The "available for booking" switch shared by the drawer, More and Profile. */
export const useAvailability = () => {
  const dispatch = useAppDispatch();
  const available = useAppSelector(selectAvailable);
  return {
    available,
    setAvailable: (next: boolean): void => {
      dispatch(availabilityChanged(next));
    },
    toggle: (): void => {
      dispatch(availabilityToggled());
    },
  };
};

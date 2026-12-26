import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { env } from '@/core/config/env';

import { getInvitations, invitationKeys, moveInvitation, respondToInvitation } from './api/invitationsService';
import type { InvitationBuckets, InvitationResponse } from './api/invitationsService';

export const useInvitations = () => useQuery({ queryKey: invitationKeys.buckets(), queryFn: getInvitations, enabled: env.authMode === 'mock' });

const JUST_NOW: Record<InvitationResponse, readonly [string, string]> = {
  accepted: ['Acceptée à l’instant', 'Accepted just now'],
  declined: ['Refusée à l’instant', 'Declined just now'],
};

/** Optimistic: the card moves tabs immediately and rolls back if the request fails. */
export const useRespondToInvitation = () => {
  const queryClient = useQueryClient();
  const key = invitationKeys.buckets();
  return useMutation({
    mutationFn: respondToInvitation,
    onMutate: async ({ id, response }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<InvitationBuckets>(key);
      if (previous) {
        queryClient.setQueryData(key, moveInvitation(previous, id, response, JUST_NOW[response]));
      }
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
};

import { mockNotFound, mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { InviteBuckets, InviteState, MockInvite } from '@/data/mock/loktore';

export type Invitation = MockInvite;
export type InvitationBuckets = InviteBuckets;
export type InvitationState = InviteState;
export type InvitationResponse = Exclude<InvitationState, 'incoming'>;

export const invitationKeys = {
  all: ['invitations'] as const,
  buckets: () => [...invitationKeys.all, 'buckets'] as const,
};

export const getInvitations = (): Promise<InvitationBuckets> => mockRequest(() => mockBackend.invitations());

export const respondToInvitation = ({ id, response }: { id: string; response: InvitationResponse }): Promise<Invitation> =>
  mockRequest(() => {
    const updated = mockBackend.respondToInvitation(id, response);
    if (!updated) throw mockNotFound('Invitation');
    return updated;
  });

/** Pure: moves an incoming invitation into the response bucket (optimistic update). */
export const moveInvitation = (
  buckets: InvitationBuckets,
  id: string,
  response: InvitationResponse,
  meta: Invitation['meta'],
): InvitationBuckets => {
  const invite = buckets.incoming.find((item) => item.id === id);
  if (!invite) return buckets;
  return {
    ...buckets,
    incoming: buckets.incoming.filter((item) => item.id !== id),
    [response]: [{ ...invite, state: response, meta }, ...buckets[response]],
  };
};

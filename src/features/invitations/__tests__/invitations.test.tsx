import { act, renderHook, waitFor } from '@testing-library/react-native';

import { resetMockBackend } from '@/data/mock/backend';
import { INVITATIONS } from '@/data/mock/loktore';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { moveInvitation } from '../api/invitationsService';
import { useInvitations, useRespondToInvitation } from '../hooks';

describe('invitations', () => {
  beforeEach(() => resetMockBackend());

  it('moves an invitation without mutating the input', () => {
    const before = JSON.stringify(INVITATIONS);
    const next = moveInvitation(INVITATIONS, 'i1', 'accepted', ['a', 'b']);
    expect(next.incoming.map((i) => i.id)).toEqual(['i2']);
    expect(next.accepted[0]).toMatchObject({ id: 'i1', state: 'accepted', meta: ['a', 'b'] });
    expect(JSON.stringify(INVITATIONS)).toBe(before);
    expect(moveInvitation(INVITATIONS, 'missing', 'declined', ['a', 'b'])).toBe(INVITATIONS);
  });

  it('accepts optimistically and keeps the result after the server confirms', async () => {
    const wrapper = makeWrapper(createTestContext());
    const hook = await renderHook(() => ({ query: useInvitations(), respond: useRespondToInvitation() }), { wrapper });
    await waitFor(() => expect(hook.result.current.query.data?.incoming).toHaveLength(2));
    await act(async () => {
      await hook.result.current.respond.mutateAsync({ id: 'i2', response: 'declined' });
    });
    await waitFor(() => expect(hook.result.current.query.data?.declined.map((i) => i.id)).toEqual(['i2']));
    expect(hook.result.current.query.data?.incoming.map((i) => i.id)).toEqual(['i1']);
  });

  it('rolls back when the server rejects the answer', async () => {
    const wrapper = makeWrapper(createTestContext());
    const hook = await renderHook(() => ({ query: useInvitations(), respond: useRespondToInvitation() }), { wrapper });
    await waitFor(() => expect(hook.result.current.query.data).toBeDefined());
    await act(async () => {
      await hook.result.current.respond.mutateAsync({ id: 'nope', response: 'accepted' }).catch(() => undefined);
    });
    await waitFor(() => expect(hook.result.current.query.data?.incoming).toHaveLength(2));
    await waitFor(() => expect(hook.result.current.respond.isError).toBe(true));
  });
});

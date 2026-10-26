import { act, renderHook, waitFor } from '@testing-library/react-native';

import { resetMockBackend } from '@/data/mock/backend';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { countUnread } from '../api/notificationsService';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useUnreadCount } from '../hooks';

describe('notifications', () => {
  beforeEach(() => resetMockBackend());

  it('counts unread safely', () => {
    expect(countUnread(undefined)).toBe(0);
  });

  it('marks one and then all as read, updating the bell count', async () => {
    const wrapper = makeWrapper(createTestContext());
    const hook = await renderHook(
      () => ({ unread: useUnreadCount(), markOne: useMarkNotificationRead(), markAll: useMarkAllNotificationsRead() }),
      { wrapper },
    );
    await waitFor(() => expect(hook.result.current.unread).toBe(5));
    await act(async () => {
      await hook.result.current.markOne.mutateAsync('n1');
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(4));
    await act(async () => {
      await hook.result.current.markAll.mutateAsync();
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(0));
  });
});

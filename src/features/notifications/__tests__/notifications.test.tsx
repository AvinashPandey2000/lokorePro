import { act, renderHook, waitFor } from '@testing-library/react-native';

import {
  getPresentedNotificationsAsync,
  addNotificationReceivedListener,
  type Notification,
} from 'expo-notifications';
import { env } from '@/core/config/env';
import { resetMockBackend } from '@/data/mock/backend';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { countUnread, startInbox, getNotifications, mergeAlerts } from '../api/notificationsService';
import { useMarkNotificationRead, useUnreadCount } from '../hooks';

describe('notifications', () => {
  beforeEach(() => resetMockBackend());

  it('counts unread safely', () => {
    expect(countUnread(undefined)).toBe(0);
  });

  it('marks one and then all as read, updating the bell count', async () => {
    const wrapper = makeWrapper(createTestContext());
    const hook = await renderHook(() => ({ unread: useUnreadCount(), markOne: useMarkNotificationRead() }), {
      wrapper,
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(5));
    await act(async () => {
      await hook.result.current.markOne.mutateAsync('n1');
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(4));
    await act(async () => {
      await hook.result.current.markOne.mutateAsync(undefined);
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(0));
  });
});

const push = (identifier: string, date: number, target = 'Appointments'): Notification => ({
  date,
  request: {
    identifier,
    trigger: null,
    content: {
      title: 'Private',
      body: 'Private',
      data: { target, extra: 'Private' },
      subtitle: null,
      sound: null,
      categoryIdentifier: null,
    },
  },
});

it('keeps only safe previews and known targets inside the current session', () => {
  const now = Date.now();
  const alerts = mergeAlerts(
    [],
    [
      push('old', now - 5000),
      push('invalid', now, 'https://example.org'),
      push('one', now / 1000),
      push('one', now),
      push('two', now - 100, 'Invitations'),
    ],
    now - 1000,
  );
  expect(alerts.map(row => row.id)).toEqual(['one', 'two']);
  const tapped = mergeAlerts(alerts, [push('one', now)], now - 1000, true);
  expect(countUnread(tapped)).toBe(1);
  expect(countUnread(mergeAlerts(tapped, [push('one', now)], now - 1000))).toBe(1);
  expect(JSON.stringify(alerts)).not.toContain('Private');
});

it('starts live with no demo rows and preserves read status on refresh', async () => {
  const mode = jest.replaceProperty(env, 'authMode', 'live');
  const context = createTestContext();
  const stop = startInbox(context.queryClient);
  try {
    const incoming = jest.mocked(addNotificationReceivedListener).mock.calls.at(-1)?.[0];
    expect(await getNotifications(context.queryClient)).toEqual([]);
    const event = push('live', Date.now(), 'Notifications');
    incoming?.(event);
    jest.mocked(getPresentedNotificationsAsync).mockResolvedValueOnce([event]);
    const hook = await renderHook(() => ({ unread: useUnreadCount(), read: useMarkNotificationRead() }), {
      wrapper: makeWrapper(context),
    });
    await waitFor(() => expect(hook.result.current.unread).toBe(1));
    await act(async () => {
      await hook.result.current.read.mutateAsync(undefined);
    });
    expect(countUnread(await getNotifications(context.queryClient))).toBe(0);
    await hook.unmount();
  } finally {
    stop?.();
    mode.restore();
  }
});

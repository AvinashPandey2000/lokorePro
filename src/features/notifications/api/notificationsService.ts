import type { QueryClient } from '@tanstack/react-query';
import {
  addNotificationReceivedListener,
  getPresentedNotificationsAsync,
  type Notification,
} from 'expo-notifications';

import { mockRequest } from '@/core/api/mockTransport';
import { env } from '@/core/config/env';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { mockBackend } from '@/data/mock/backend';
import type { MockNotification } from '@/data/mock/backend';

export type AppNotification = MockNotification;
export const inboxKey = () => ['notifications', env.authMode] as const;

// No server inbox contract yet. Only retain safe routing metadata from this session.
let since = Infinity;
export function mergeAlerts(rows: AppNotification[], events: Notification[], start: number, read = false) {
  const items = new Map(rows.map(row => [row.id, row]));
  for (const { request, date } of events) {
    const id = request.identifier;
    const target = request.content.data?.target;
    const at = date < 1e12 ? date * 1000 : date;
    if (
      !id ||
      (items.has(id) && !read) ||
      !(at >= start && at <= Date.now()) ||
      typeof target !== 'string' ||
      !hrefForTarget(target)
    )
      continue;
    items.set(id, {
      id,
      at,
      target,
      read,
      icon: target.startsWith('Appointment') ? 'calendar' : target === 'Invitations' ? 'activity' : 'bell',
      title: ['Nouvelle notification', 'New notification'],
      desc: ['Mise à jour de votre espace', 'Your workspace has an update'],
    });
  }
  return Array.from(items.values())
    .sort((a, b) => b.at - a.at)
    .slice(0, 100);
}

export function receiveAlert(client: QueryClient, event: Notification, read = false) {
  if (since !== Infinity)
    client.setQueryData<AppNotification[]>(inboxKey(), (rows = []) =>
      mergeAlerts(rows, [event], since, read),
    );
}

export function startInbox(client: QueryClient) {
  if (env.authMode !== 'live') return;
  since = Date.now();
  const sub = addNotificationReceivedListener(event => receiveAlert(client, event));
  return () => {
    since = Infinity;
    sub.remove();
  };
}

export function getNotifications(client: QueryClient): Promise<AppNotification[]> {
  if (env.authMode === 'mock') return mockRequest(() => mockBackend.notifications());
  return getPresentedNotificationsAsync().then(events =>
    mergeAlerts(client.getQueryData(inboxKey()) ?? [], events, since),
  );
}

export function markRead(id?: string): Promise<void> {
  if (env.authMode === 'live') return Promise.resolve();
  return mockRequest(() =>
    id ? mockBackend.markNotificationRead(id) : mockBackend.markAllNotificationsRead(),
  );
}

export const countUnread = (rows: readonly AppNotification[] = []) => rows.filter(row => !row.read).length;

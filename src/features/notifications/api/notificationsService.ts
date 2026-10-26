import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { MockNotification } from '@/data/mock/backend';

export type AppNotification = MockNotification;

export const notificationKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationKeys.all, 'list'] as const,
};

export const getNotifications = (): Promise<AppNotification[]> => mockRequest(() => mockBackend.notifications());

export const markNotificationRead = (id: string): Promise<void> => mockRequest(() => mockBackend.markNotificationRead(id));

export const markAllNotificationsRead = (): Promise<void> => mockRequest(() => mockBackend.markAllNotificationsRead());

export const countUnread = (notifications: readonly AppNotification[] | undefined): number =>
  notifications?.filter((notif) => !notif.read).length ?? 0;

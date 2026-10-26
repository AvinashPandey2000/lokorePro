import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  countUnread,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationKeys,
} from './api/notificationsService';
import type { AppNotification } from './api/notificationsService';

const NOTIFICATIONS_STALE_MS = 60_000;

export const useNotifications = () =>
  useQuery({ queryKey: notificationKeys.list(), queryFn: getNotifications, staleTime: NOTIFICATIONS_STALE_MS });

/** Unread count for the header bell; shares the list query's cache. */
export const useUnreadCount = (): number => {
  const { data } = useQuery({
    queryKey: notificationKeys.list(),
    queryFn: getNotifications,
    staleTime: NOTIFICATIONS_STALE_MS,
    select: countUnread,
  });
  return data ?? 0;
};

const setRead = (list: AppNotification[] | undefined, id: string | null): AppNotification[] | undefined =>
  list?.map((notif) => (id === null || notif.id === id ? { ...notif, read: true } : notif));

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id) => {
      queryClient.setQueryData<AppNotification[]>(notificationKeys.list(), (list) => setRead(list, id));
    },
    onError: () => queryClient.invalidateQueries({ queryKey: notificationKeys.list() }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => {
      queryClient.setQueryData<AppNotification[]>(notificationKeys.list(), (list) => setRead(list, null));
    },
    onError: () => queryClient.invalidateQueries({ queryKey: notificationKeys.list() }),
  });
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { countUnread, getNotifications, inboxKey, markRead } from './api/notificationsService';
import type { AppNotification } from './api/notificationsService';

export function useNotifications() {
  const client = useQueryClient();
  return useQuery({
    queryKey: inboxKey(),
    queryFn: () => getNotifications(client),
    staleTime: 60_000,
    networkMode: 'always',
  });
}

export const useUnreadCount = () => countUnread(useNotifications().data);

export function useMarkNotificationRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: markRead,
    networkMode: 'always',
    onMutate: id => {
      client.setQueryData<AppNotification[]>(inboxKey(), rows =>
        rows?.map(row => (!id || row.id === id ? { ...row, read: true } : row)),
      );
    },
    onError: () => client.invalidateQueries({ queryKey: inboxKey() }),
  });
}

import {
  type NotificationResponse,
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
} from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { receiveAlert, startInbox } from '@/features/notifications/api/notificationsService';
import { queryClient } from '@/core/query/queryClient';
import { logger } from '../logging/logger';
import { t } from '../i18n';
import { registerPushToken } from '@/features/auth/api/authService';

import {
  getDevicePushToken,
  getPushPermission,
  ensureDefaultChannel,
  registerBackgroundNotificationTask,
} from './notifications';
import { hrefForTarget } from './notificationTarget';

/**
 * Owns push for a signed-in session (FUNCTIONALITY_RULES §13): Android channel,
 * device-token registration when permission is already granted (the prompt
 * itself is only shown from Settings, after explaining why), and routing a
 * tapped notification to its validated target. Renders nothing.
 */
export function NotificationsBridge() {
  useEffect(() => startInbox(queryClient), []);
  const handledResponseId = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await ensureDefaultChannel(t('notifications.channelName'));
      await registerBackgroundNotificationTask();
      const permission = await getPushPermission();
      if (cancelled || permission.status !== 'granted') return;
      const token = await getDevicePushToken();
      if (cancelled || !token) return;
      try {
        await registerPushToken(token);
      } catch (error) {
        logger.warn('[push] token registration failed', error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const open = (response: NotificationResponse | null) => {
      if (!response) return;
      clearLastNotificationResponse();
      const id = response.notification.request.identifier;
      // A cold-start response is also delivered to the listener; handle it once.
      if (handledResponseId.current === id) return;
      handledResponseId.current = id;
      receiveAlert(queryClient, response.notification, true);
      const href = hrefForTarget(response.notification.request.content.data?.target);
      if (href) router.push(href);
    };
    open(getLastNotificationResponse());
    const subscription = addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);

  return null;
}

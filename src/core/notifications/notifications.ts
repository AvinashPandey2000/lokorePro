import { isDevice } from 'expo-device';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  PermissionStatus,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  registerTaskAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { defineTask } from 'expo-task-manager';
import { Platform } from 'react-native';

import { logger } from '../logging/logger';

// Push notifications through expo-notifications (replacing Firebase Messaging +
// Notifee). FCM on Android via google-services.json, APNs on iOS.
//
// Every entry point fails soft: a simulator, a missing Firebase config or a
// denied permission must never take the app down over a notification.

export const DEFAULT_CHANNEL_ID = 'default';
export const BACKGROUND_NOTIFICATION_TASK = 'loktore-background-notification';

export type PushPermission = 'granted' | 'denied' | 'undetermined';

// Headless tasks must be defined at module scope: when a notification arrives
// with the app killed, JS boots without rendering any component, so a handler
// registered inside a component would never exist. This module is imported by
// the root layout, which is evaluated in that headless boot too.
defineTask(BACKGROUND_NOTIFICATION_TASK, async () => {
  // Data-only pushes need no work yet; the handler exists so the OS delivers
  // them instead of logging "no task registered". Never log the payload — it
  // can carry patient information.
});

/** Foreground presentation. Called once at startup. */
export const configureForegroundPresentation = (): void => {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
};

export const registerBackgroundNotificationTask = async (): Promise<void> => {
  try {
    await registerTaskAsync(BACKGROUND_NOTIFICATION_TASK);
  } catch (error) {
    logger.warn('[push] background task registration failed', error);
  }
};

/** Android 8+ requires a channel before anything can be shown. */
export const ensureDefaultChannel = async (name: string): Promise<void> => {
  if (Platform.OS !== 'android') return;
  try {
    await setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
      name,
      importance: AndroidImportance.HIGH,
      // Hide content on the lock screen: a preview could expose patient data.
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
  } catch (error) {
    logger.warn('[push] channel setup failed', error);
  }
};

const toPermission = (status: PermissionStatus): PushPermission => {
  if (status === PermissionStatus.GRANTED) return 'granted';
  if (status === PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
};

export interface PermissionState {
  status: PushPermission;
  /** False once the OS will no longer show the prompt — only Settings can change it. */
  canAskAgain: boolean;
}

async function permissionState(request: boolean): Promise<PermissionState> {
  try {
    const result = request
      ? await requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } })
      : await getPermissionsAsync();
    return { status: toPermission(result.status), canAskAgain: result.canAskAgain };
  } catch {
    return { status: 'undetermined', canAskAgain: false };
  }
}

export const getPushPermission = () => permissionState(false);

/** Shows the system prompt only from Settings. */
export const requestPushPermission = () => permissionState(true);

/** The native FCM (Android) / APNs (iOS) token, or null when unavailable. */
export const getDevicePushToken = async (): Promise<string | null> => {
  if (!isDevice) {
    return null;
  }
  try {
    const token = await getDevicePushTokenAsync();
    return typeof token.data === 'string' ? token.data : null;
  } catch (error) {
    logger.warn('[push] device token unavailable', error);
    return null;
  }
};

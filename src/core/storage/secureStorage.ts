import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { logger } from '../logging/logger';

// The session token lives only in the Keychain / Android Keystore through
// `expo-secure-store` (FUNCTIONALITY_RULES §7) — never in AsyncStorage, Redux or
// logs. An in-memory copy avoids a Keychain round-trip on every request.
//
// FRESH-INSTALL RESET: the iOS Keychain OUTLIVES an uninstall. Reinstall the
// app and the previous owner's token is still there, so the new user would be
// silently signed in as someone else, with access to their patient records.
// The "this install has been seen" marker lives in AsyncStorage, which IS
// cleared on uninstall — that asymmetry is what makes detection work.
//
//  1. Operations are serialized: the request interceptor and session restore
//     race at startup and would otherwise both run the reset.
//  2. The marker is written only AFTER the reset, so a failed reset is retried
//     on the next launch instead of being marked as handled.

const API_TOKEN_KEY = 'auth.apiToken';
const INSTALL_MARKER_KEY = 'auth.installMarker';

let cachedToken: string | null | undefined;
let pending: Promise<void> = Promise.resolve();

// Reads, writes and logout must finish in order even when a native call fails.
function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation);
  pending = result.then(() => undefined, () => undefined);
  return result;
}

const markInstalled = async (): Promise<void> => {
  await AsyncStorage.setItem(INSTALL_MARKER_KEY, 'installed');
};

export const getStoredApiToken = (): Promise<string | null> =>
  serialized(async () => {
    if (cachedToken !== undefined) return cachedToken;
    try {
      if ((await AsyncStorage.getItem(INSTALL_MARKER_KEY)) !== 'installed') {
        await SecureStore.deleteItemAsync(API_TOKEN_KEY);
        await markInstalled();
        cachedToken = null;
      } else {
        cachedToken = await SecureStore.getItemAsync(API_TOKEN_KEY);
      }
      return cachedToken;
    } catch {
      // Never fall through to a previous installation's Keychain entry.
      logger.warn('Could not verify the stored session');
      return null;
    }
  });

export const setStoredApiToken = (token: string): Promise<void> =>
  serialized(async () => {
    await SecureStore.setItemAsync(API_TOKEN_KEY, token, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
    await markInstalled();
    cachedToken = token;
  });

export const clearStoredApiToken = (): Promise<void> =>
  serialized(async () => {
    cachedToken = null;
    try {
      await SecureStore.deleteItemAsync(API_TOKEN_KEY);
    } catch {
      // Invalidate the non-secret marker so a cold start retries deletion.
      try {
        await AsyncStorage.removeItem(INSTALL_MARKER_KEY);
      } catch {
        logger.error('Could not invalidate the local session');
      }
      logger.warn('Failed to clear the session token');
    }
  });

/** Test hook: forgets the in-memory state so each test starts cold. */
export const resetSecureStorageCache = (): void => {
  cachedToken = undefined;
};

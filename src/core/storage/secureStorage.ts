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
//  1. The check is single-flighted: the request interceptor and session restore
//     race at startup and would otherwise both run the reset.
//  2. The marker is written only AFTER the reset, so a failed reset is retried
//     on the next launch instead of being marked as handled.

const API_TOKEN_KEY = 'auth.apiToken';
const INSTALL_MARKER_KEY = 'auth.installMarker';

let cachedToken: string | null | undefined;
let freshInstallCheck: Promise<boolean> | null = null;

const isFreshInstall = (): Promise<boolean> => {
  if (!freshInstallCheck) {
    freshInstallCheck = (async () => {
      try {
        return (await AsyncStorage.getItem(INSTALL_MARKER_KEY)) === null;
      } catch {
        // If we cannot tell, assume not fresh: wrongly clearing a live session
        // signs a legitimate user out on every launch.
        return false;
      }
    })();
  }
  return freshInstallCheck;
};

const markInstalled = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(INSTALL_MARKER_KEY, 'installed');
    freshInstallCheck = Promise.resolve(false);
  } catch (error) {
    logger.warn('Failed to record the install marker', error);
  }
};

const resetIfFreshInstall = async (): Promise<void> => {
  if (!(await isFreshInstall())) {
    return;
  }
  try {
    await SecureStore.deleteItemAsync(API_TOKEN_KEY);
  } catch (error) {
    logger.warn('Failed to clear a previous install token', error);
    return;
  }
  await markInstalled();
};

export const getStoredApiToken = async (): Promise<string | null> => {
  if (cachedToken !== undefined) {
    return cachedToken;
  }
  // Must run before the read, or a reinstall would return the previous owner's token.
  await resetIfFreshInstall();
  try {
    cachedToken = await SecureStore.getItemAsync(API_TOKEN_KEY);
  } catch (error) {
    logger.warn('Failed to read the session token', error);
    cachedToken = null;
  }
  return cachedToken;
};

export const setStoredApiToken = async (token: string): Promise<void> => {
  cachedToken = token;
  await SecureStore.setItemAsync(API_TOKEN_KEY, token, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  // Record the install here too: a user who signs in before any read would
  // otherwise still look "fresh" and lose the token on the next read.
  await markInstalled();
};

export const clearStoredApiToken = async (): Promise<void> => {
  cachedToken = null;
  try {
    await SecureStore.deleteItemAsync(API_TOKEN_KEY);
  } catch (error) {
    logger.warn('Failed to clear the session token', error);
  }
};

/** Test hook: forgets the in-memory state so each test starts cold. */
export const resetSecureStorageCache = (): void => {
  cachedToken = undefined;
  freshInstallCheck = null;
};

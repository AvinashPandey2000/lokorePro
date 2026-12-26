import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import type { ApiSession, SessionTokens } from '../api/session';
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
// A separate entry: some iOS releases reject values above about 2 KB, and an
// access and refresh token together can exceed that.
const REFRESH_TOKEN_KEY = 'auth.refreshToken';
const KEYCHAIN_OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
const INSTALL_MARKER_KEY = 'auth.installMarker';

let cachedSession: ApiSession | null | undefined;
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

function parseSession(value: string | null): ApiSession | null {
  if (!value) return null;
  // Older installs stored the raw access token.
  if (!value.startsWith('{')) return { token: value, accountId: null };
  const data: unknown = JSON.parse(value);
  if (
    !data || typeof data !== 'object' ||
    !('token' in data) || typeof data.token !== 'string' || !data.token ||
    !('accountId' in data) || (data.accountId !== null && typeof data.accountId !== 'string')
  ) return null;
  return { token: data.token, accountId: data.accountId };
}

/** The owner is stored too, so an interrupted write never pairs two accounts. */
function parseRefreshToken(value: string | null, accountId: string | null): string | null {
  if (!value) return null;
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== 'object' || !('accountId' in data) || data.accountId !== accountId) return null;
    return 'refreshToken' in data && typeof data.refreshToken === 'string' ? data.refreshToken : null;
  } catch {
    // An unreadable entry only means the user signs in again on expiry.
    return null;
  }
}

async function writeSession(session: ApiSession): Promise<void> {
  const { token, accountId, refreshToken } = session;
  if (refreshToken) {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, JSON.stringify({ accountId, refreshToken }), KEYCHAIN_OPTIONS);
  } else {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  }
  await SecureStore.setItemAsync(API_TOKEN_KEY, JSON.stringify({ token, accountId }), KEYCHAIN_OPTIONS);
}

export const getStoredSession = (): Promise<ApiSession | null> =>
  serialized(async () => {
    if (cachedSession !== undefined) return cachedSession;
    try {
      if ((await AsyncStorage.getItem(INSTALL_MARKER_KEY)) !== 'installed') {
        await SecureStore.deleteItemAsync(API_TOKEN_KEY);
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        await markInstalled();
        cachedSession = null;
      } else {
        const session = parseSession(await SecureStore.getItemAsync(API_TOKEN_KEY));
        cachedSession = session && {
          ...session,
          refreshToken: parseRefreshToken(await SecureStore.getItemAsync(REFRESH_TOKEN_KEY), session.accountId),
        };
      }
      return cachedSession;
    } catch {
      // Never fall through to a previous installation's Keychain entry.
      logger.warn('Could not verify the stored session');
      return null;
    }
  });

export const getStoredApiToken = async (): Promise<string | null> =>
  (await getStoredSession())?.token ?? null;

export const setStoredApiToken = (
  token: string,
  accountId: string | null = null,
  refreshToken: string | null = null,
): Promise<void> =>
  serialized(async () => {
    const session = { token, accountId, refreshToken };
    await writeSession(session);
    await markInstalled();
    cachedSession = session;
  });

/** Stores rotated tokens, unless the user signed out or switched account meanwhile. */
export const replaceStoredTokens = (previousToken: string, next: SessionTokens): Promise<boolean> =>
  serialized(async () => {
    if (cachedSession?.token !== previousToken) return false;
    const session = { ...next, accountId: cachedSession.accountId };
    // The server already retired the old pair, so keep the new one in memory
    // even if the Keychain write fails. A cold start then asks for sign-in.
    cachedSession = session;
    try {
      await writeSession(session);
    } catch {
      logger.warn('Could not persist the refreshed session');
    }
    return true;
  });

export const clearStoredApiToken = (): Promise<void> =>
  serialized(async () => {
    cachedSession = null;
    try {
      await SecureStore.deleteItemAsync(API_TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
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
  cachedSession = undefined;
};

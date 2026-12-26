import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import {
  clearStoredApiToken,
  getStoredApiToken,
  getStoredSession,
  replaceStoredTokens,
  resetSecureStorageCache,
  setStoredApiToken,
} from '../secureStorage';

const resetSecureStore = (SecureStore as unknown as { __reset: () => void }).__reset;

describe('secureStorage', () => {
  beforeEach(async () => {
    resetSecureStore();
    await AsyncStorage.clear();
    resetSecureStorageCache();
  });

  it('round-trips the token through the secure store only', async () => {
    await setStoredApiToken('tok');
    resetSecureStorageCache();
    expect(await getStoredApiToken()).toBe('tok');
    expect(await AsyncStorage.getItem('auth.apiToken')).toBeNull();
  });

  it('clears the token', async () => {
    await setStoredApiToken('tok');
    await clearStoredApiToken();
    resetSecureStorageCache();
    expect(await getStoredApiToken()).toBeNull();
  });

  it("drops a previous install's Keychain token on a fresh install", async () => {
    // Simulates a reinstall: the Keychain survived but AsyncStorage (and its
    // install marker) was wiped.
    await SecureStore.setItemAsync('auth.apiToken', 'previous-owner');
    expect(await getStoredApiToken()).toBeNull();
    expect(await AsyncStorage.getItem('auth.installMarker')).toBe('installed');
  });

  it('keeps the token across launches once the install is known', async () => {
    await setStoredApiToken('tok');
    resetSecureStorageCache();
    expect(await getStoredApiToken()).toBe('tok');
  });

  it('single-flights the fresh-install check', async () => {
    await SecureStore.setItemAsync('auth.apiToken', 'previous-owner');
    const [a, b] = await Promise.all([getStoredApiToken(), getStoredApiToken()]);
    expect(a).toBeNull();
    expect(b).toBeNull();
  });

  it('refuses to restore if an earlier installation cannot be erased', async () => {
    await SecureStore.setItemAsync('auth.apiToken', 'old-session');
    jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(new Error());
    expect(await getStoredApiToken()).toBeNull();
    expect(await AsyncStorage.getItem('auth.installMarker')).toBeNull();
    expect(await getStoredApiToken()).toBeNull();
    expect(await SecureStore.getItemAsync('auth.apiToken')).toBeNull();
  });

  it('does not restore an unverified installation or cache a failed token write', async () => {
    await setStoredApiToken('original');
    resetSecureStorageCache();
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error());
    expect(await getStoredApiToken()).toBeNull();
    expect(await getStoredApiToken()).toBe('original');
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error());
    await expect(setStoredApiToken('new')).rejects.toThrow();
    expect(await getStoredApiToken()).toBe('original');
  });

  it('retries deletion on cold start after a native sign-out failure', async () => {
    await setStoredApiToken('old-session');
    jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(new Error());
    await clearStoredApiToken();
    resetSecureStorageCache();
    expect(await getStoredApiToken()).toBeNull();
  });

  it('orders a fresh install reset before a concurrent sign-in', async () => {
    await Promise.all([getStoredApiToken(), setStoredApiToken('new-session')]);
    resetSecureStorageCache();
    expect(await getStoredApiToken()).toBe('new-session');
  });
});

it('reads pre-upgrade raw tokens and rejects incomplete session records', async () => {
  await AsyncStorage.setItem('auth.installMarker', 'installed');
  await SecureStore.setItemAsync('auth.apiToken', 'legacy');
  resetSecureStorageCache();
  expect(await getStoredApiToken()).toBe('legacy');
  await SecureStore.setItemAsync('auth.apiToken', '{"accountId":"orphan"}');
  resetSecureStorageCache();
  expect(await getStoredApiToken()).toBeNull();
  await clearStoredApiToken();
});

describe('refresh token', () => {
  beforeEach(async () => {
    resetSecureStore();
    await AsyncStorage.clear();
    resetSecureStorageCache();
  });

  it('survives a relaunch, rotates with the session and is erased on sign-out', async () => {
    await setStoredApiToken('a1', 'account', 'r1');
    expect(await replaceStoredTokens('a1', { token: 'a2', refreshToken: 'r2' })).toBe(true);
    resetSecureStorageCache();
    expect(await getStoredSession()).toEqual({ token: 'a2', accountId: 'account', refreshToken: 'r2' });
    await clearStoredApiToken();
    expect(await SecureStore.getItemAsync('auth.refreshToken')).toBeNull();
    expect(await replaceStoredTokens('a2', { token: 'a3', refreshToken: 'r3' })).toBe(false);
  });

  it('never pairs a refresh token with another account', async () => {
    await setStoredApiToken('a1', 'account', 'r1');
    for (const value of [JSON.stringify({ accountId: 'other', refreshToken: 'r9' }), 'damaged']) {
      await SecureStore.setItemAsync('auth.refreshToken', value);
      resetSecureStorageCache();
      expect(await getStoredSession()).toEqual({ token: 'a1', accountId: 'account', refreshToken: null });
    }
  });

  it('keeps rotated tokens in memory when the Keychain write fails', async () => {
    await setStoredApiToken('a1', 'account', 'r1');
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error());
    expect(await replaceStoredTokens('a1', { token: 'a2', refreshToken: 'r2' })).toBe(true);
    expect(await getStoredApiToken()).toBe('a2');
  });
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { clearStoredApiToken, getStoredApiToken, resetSecureStorageCache, setStoredApiToken } from '../secureStorage';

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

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
});

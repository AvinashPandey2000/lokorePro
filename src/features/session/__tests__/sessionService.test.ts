import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { showToast, subscribeToToasts } from '@/core/feedback/toast';
import { availabilityChanged } from '@/core/store/availabilitySlice';
import { notifyUnauthorized } from '@/core/api/session';
import { getStoredApiToken, resetSecureStorageCache } from '@/core/storage/secureStorage';
import { createTestContext } from '@/test-utils/providers';
import type { TestContext } from '@/test-utils/providers';

import { restoreSession, signIn, signOut, wireApiSession } from '../sessionService';

const deps = ({ store, queryClient }: TestContext) => ({ dispatch: store.dispatch, queryClient });

const resetSecureStore = (SecureStore as unknown as { __reset: () => void }).__reset;

describe('session service', () => {
  beforeEach(async () => {
    resetSecureStore();
    await AsyncStorage.clear();
    resetSecureStorageCache();
  });

  it('restores signed out when there is no token, signed in when there is', async () => {
    const context = createTestContext();
    await restoreSession({ dispatch: context.store.dispatch });
    expect(context.store.getState().session.status).toBe('signedOut');

    await signIn(deps(context), { token: 'tok', userId: 'u1' });
    resetSecureStorageCache();
    const next = createTestContext();
    await restoreSession({ dispatch: next.store.dispatch });
    expect(next.store.getState().session).toMatchObject({ status: 'signedIn', userId: 'u1' });
  });

  it('signs in without a token in mock mode, so a relaunch returns to sign-in', async () => {
    const context = createTestContext();
    await signIn(deps(context), { token: null, userId: null });
    expect(context.store.getState().session.status).toBe('signedIn');
    expect(await getStoredApiToken()).toBeNull();
  });

  it('clears the token, user data and cached queries on sign-out', async () => {
    const context = createTestContext();
    await signIn(deps(context), { token: 'tok', userId: 'u1' });
    context.queryClient.setQueryData(['patients', 'list'], [{ id: 'p1' }]);
    context.store.dispatch(availabilityChanged(false));
    showToast({ title: 'Saved', tone: 'success' });
    const listener = jest.fn();
    const unsubscribe = subscribeToToasts(listener);
    await signOut(deps(context), 'user');
    unsubscribe();
    expect(listener).toHaveBeenLastCalledWith([]);
    expect(context.store.getState().availability.available).toBe(true);
    expect(context.store.getState().session).toMatchObject({ status: 'signedOut', userId: null, lastSignOutReason: 'user' });
    expect(context.queryClient.getQueryData(['patients', 'list'])).toBeUndefined();
    expect(await getStoredApiToken()).toBeNull();
  });

  it('routes a 401 from the API client through the central sign-out', async () => {
    const context = createTestContext();
    await signIn(deps(context), { token: 'tok', userId: 'u1' });
    wireApiSession(deps(context));
    notifyUnauthorized();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(context.store.getState().session).toMatchObject({ status: 'signedOut', lastSignOutReason: 'sessionExpired' });
  });
});

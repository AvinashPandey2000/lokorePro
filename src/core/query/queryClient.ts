import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import type { AppStateStatus } from 'react-native';

import { TIMING } from '@/constants/timings';

import { isAppError } from '../api/appError';

// The one QueryClient (FUNCTIONALITY_RULES §8). Defaults are tuned for a mobile
// app on an expensive, intermittent connection; features override freshness per
// query where the business rule needs it.

const MINUTE = 60_000;
const MAX_RETRIES = 2;

export const shouldRetryQuery = (failureCount: number, error: unknown): boolean => {
  if (failureCount >= MAX_RETRIES) {
    return false;
  }
  // Retrying a 401 delays the sign-out the interceptor already triggered;
  // retrying a 422 re-submits input the server already rejected. Only transient
  // failures — network drops, timeouts, 5xx — are worth another attempt.
  return isAppError(error) && error.isRetryable;
};

export const retryDelay = (attempt: number, error: unknown): number => {
  if (isAppError(error) && error.retryAfterMs !== undefined) {
    return Math.min(error.retryAfterMs, TIMING.RETRY_MAX_MS);
  }
  return Math.min(TIMING.RETRY_BASE_MS * 2 ** attempt, TIMING.RETRY_MAX_MS);
};

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Navigating back and forth should be free on a metered connection;
        // five minutes is short enough that stale data is not a clinical risk.
        staleTime: 5 * MINUTE,
        gcTime: process.env.NODE_ENV === 'test' ? Infinity : 30 * MINUTE,
        retry: shouldRetryQuery,
        retryDelay,
        refetchOnReconnect: true,
      },
      mutations: {
        gcTime: process.env.NODE_ENV === 'test' ? Infinity : 5 * MINUTE,
        // A mutation is a side effect: an automatic retry risks double-booking
        // an appointment. Retries must be an explicit decision at the call site.
        retry: false,
      },
    },
  });

export const queryClient = createQueryClient();

/** Refetch stale data when the app returns to the foreground. */
const onAppStateChange = (status: AppStateStatus): void => {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
};

let lifecycleWired = false;

/** Connects TanStack Query to AppState and NetInfo. Idempotent. Returns cleanup. */
export const wireQueryLifecycle = (): (() => void) => {
  if (lifecycleWired) {
    return () => {};
  }
  lifecycleWired = true;

  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );
  const subscription = AppState.addEventListener('change', onAppStateChange);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    subscription.remove();
    onlineManager.setEventListener(() => undefined);
    lifecycleWired = false;
  };
};

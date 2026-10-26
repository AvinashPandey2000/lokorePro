import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';

import { env } from '@/core/config/env';

// A provider tablet left unlocked on a clinic desk between patients: whoever
// picks it up inherits the session. An idle timeout is the standard mitigation.
//
// Measured across backgrounding too: the OS suspends JS timers in the
// background, so the wall-clock time is recorded on background and compared on
// foreground. `EXPO_PUBLIC_IDLE_LOGOUT_MINUTES=0` disables it.

export interface UseIdleLogoutOptions {
  onTimeout: () => void;
  timeoutMinutes?: number;
  /** Skip while signed out, so no timer runs for anonymous users. */
  enabled?: boolean;
}

const MINUTE_MS = 60_000;

/** True when the app spent at least the idle window in the background. */
export const hasIdleWindowElapsed = (backgroundedAt: number | null, now: number, timeoutMs: number): boolean =>
  backgroundedAt !== null && timeoutMs > 0 && now - backgroundedAt >= timeoutMs;

export const useIdleLogout = ({
  onTimeout,
  timeoutMinutes = env.idleLogoutMinutes,
  enabled = true,
}: UseIdleLogoutOptions): { registerActivity: () => void } => {
  const timeoutMs = Math.max(0, timeoutMinutes) * MINUTE_MS;
  const isActive = enabled && timeoutMs > 0;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  // A ref, so a new callback identity from the parent does not restart the
  // timer on every render — which would make the timeout unreachable.
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const registerActivity = useCallback(() => {
    if (!isActive) return;
    clear();
    timerRef.current = setTimeout(() => onTimeoutRef.current(), timeoutMs);
  }, [clear, isActive, timeoutMs]);

  useEffect(() => {
    if (!isActive) {
      clear();
      return;
    }
    registerActivity();

    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') {
        const since = backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (hasIdleWindowElapsed(since, Date.now(), timeoutMs)) {
          clear();
          onTimeoutRef.current();
          return;
        }
        registerActivity();
        return;
      }
      if (backgroundedAtRef.current === null) {
        backgroundedAtRef.current = Date.now();
      }
      clear();
    });

    return () => {
      subscription.remove();
      clear();
    };
  }, [clear, isActive, registerActivity, timeoutMs]);

  return { registerActivity };
};

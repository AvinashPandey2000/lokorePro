import type { QueryClient } from '@tanstack/react-query';

import { env } from '@/core/config/env';
import { configureApiSession } from '@/core/api/session';
import { logoutRemote } from '@/features/auth/api/authService';
import { clearToasts } from '@/core/feedback/toast';
import { setCrashReportingUser } from '@/core/logging/crashReporting';
import { logger } from '@/core/logging/logger';
import { sessionRestored, signedIn, signedOut } from '@/core/store/sessionSlice';
import type { SignOutReason } from '@/core/store/sessionSlice';
import type { AppDispatch } from '@/core/store/store';
import {
  clearStoredApiToken,
  getStoredSession,
  replaceStoredTokens,
  setStoredApiToken,
} from '@/core/storage/secureStorage';

// The one central session flow (FUNCTIONALITY_RULES §7 Authentication). Every
// sign-out — the drawer, the More screen, a 401 from the API, the idle timer —
// goes through `signOut`, so they all clear the same things in the same order.
// Navigation is not done here: route guards in the root layout react to the
// session status.

interface SessionDeps {
  dispatch: AppDispatch;
  queryClient: QueryClient;
}

export interface SignInInput {
  /** Null in mock auth mode, where the UI-only flow issues no real token. */
  token: string | null;
  userId: string | null;
  refreshToken?: string | null;
}

/** Rebuilds session metadata from the secure-store token at launch. */
export const restoreSession = async ({ dispatch }: Pick<SessionDeps, 'dispatch'>): Promise<void> => {
  try {
    const session = await getStoredSession();
    dispatch(sessionRestored(session ? { userId: session.accountId } : null));
  } catch (error) {
    logger.warn('[session] restore failed', error);
    dispatch(sessionRestored(null));
  }
};

export const signIn = async ({ dispatch }: SessionDeps, { token, userId, refreshToken }: SignInInput): Promise<void> => {
  if (!token && env.authMode === 'live') throw new Error('Missing provider session');
  if (token) {
    await setStoredApiToken(token, userId, refreshToken);
  }
  setCrashReportingUser(userId);
  dispatch(signedIn({ userId }));
};

/** Idempotent: repeated calls (several in-flight 401s) leave the same end state. */
export const signOut = async ({ dispatch, queryClient }: SessionDeps, reason: SignOutReason): Promise<void> => {
  // An expired session has nothing left to revoke.
  const session = reason === 'sessionExpired' ? null : await getStoredSession();
  await clearStoredApiToken();
  // User-specific server data must not survive into the next account.
  queryClient.clear();
  clearToasts();
  setCrashReportingUser(null);
  dispatch(signedOut(reason));
  // Best effort: being offline must never keep someone signed in on the device.
  if (session) {
    void logoutRemote(session).catch(() => logger.warn('[session] remote sign-out failed'));
  }
};

/** Hands the API client the token reader and the 401 handler, once at startup. */
export const wireApiSession = (deps: SessionDeps): void => {
  configureApiSession({
    readSession: getStoredSession,
    replaceTokens: replaceStoredTokens,
    onUnauthorized: () => {
      void signOut(deps, 'sessionExpired');
    },
  });
};

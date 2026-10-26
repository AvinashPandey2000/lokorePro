import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

// Session METADATA only. The token itself lives in expo-secure-store
// (`core/storage/secureStorage.ts`) and never enters Redux.

export type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

export interface SessionState {
  status: SessionStatus;
  /** Opaque id of the signed-in provider; null while signed out. */
  userId: string | null;
  /** Why the last sign-out happened, so the sign-in screen can explain it. */
  lastSignOutReason: SignOutReason | null;
}

export type SignOutReason = 'user' | 'sessionExpired' | 'idle';

const initialState: SessionState = {
  status: 'restoring',
  userId: null,
  lastSignOutReason: null,
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionRestored: (state, action: PayloadAction<{ userId: string | null } | null>) => {
      state.status = action.payload ? 'signedIn' : 'signedOut';
      state.userId = action.payload?.userId ?? null;
    },
    signedIn: (state, action: PayloadAction<{ userId: string | null }>) => {
      state.status = 'signedIn';
      state.userId = action.payload.userId;
      state.lastSignOutReason = null;
    },
    signedOut: (state, action: PayloadAction<SignOutReason>) => {
      state.status = 'signedOut';
      state.userId = null;
      state.lastSignOutReason = action.payload;
    },
    signOutReasonAcknowledged: (state) => {
      state.lastSignOutReason = null;
    },
  },
});

export const { sessionRestored, signedIn, signedOut, signOutReasonAcknowledged } =
  sessionSlice.actions;

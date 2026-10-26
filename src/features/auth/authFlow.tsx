import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import type { AuthSession, RegisterProviderInput } from './model';

// State that spans several auth screens, scoped to the (auth) route group
// rather than Redux: only that subtree needs it and it is dropped on leave.
//   - `draft`: the three-step sign-up form.
//   - `pendingSession`: the session returned by OTP verification, held until
//     the user confirms on the role screen and enters the app.

export type SignUpDraft = Partial<RegisterProviderInput>;

interface AuthFlowValue {
  draft: SignUpDraft;
  updateDraft: (patch: SignUpDraft) => void;
  resetDraft: () => void;
  pendingSession: AuthSession | null;
  setPendingSession: (session: AuthSession | null) => void;
}

const AuthFlowContext = createContext<AuthFlowValue | null>(null);

export function AuthFlowProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<SignUpDraft>({});
  const [pendingSession, setPendingSession] = useState<AuthSession | null>(null);
  const value = useMemo<AuthFlowValue>(
    () => ({
      draft,
      updateDraft: (patch) => setDraft((current) => ({ ...current, ...patch })),
      resetDraft: () => setDraft({}),
      pendingSession,
      setPendingSession,
    }),
    [draft, pendingSession],
  );
  return <AuthFlowContext.Provider value={value}>{children}</AuthFlowContext.Provider>;
}

export const useAuthFlow = (): AuthFlowValue => {
  const context = useContext(AuthFlowContext);
  if (!context) {
    throw new Error('useAuthFlow must be used inside <AuthFlowProvider>');
  }
  return context;
};

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useAppDispatch } from '@/core/store/hooks';
import type { SignOutReason } from '@/core/store/sessionSlice';
import { hapticSuccess } from '@/utils/haptics';

import { signIn, signOut } from './sessionService';
import type { SignInInput } from './sessionService';

/** Screen-facing wrapper around the central session flow. */
export const useSession = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const handleSignIn = useCallback(
    async (input: SignInInput) => {
      await signIn({ dispatch, queryClient }, input);
      void hapticSuccess();
    },
    [dispatch, queryClient],
  );
  const handleSignOut = useCallback(
    (reason: SignOutReason = 'user') => signOut({ dispatch, queryClient }, reason),
    [dispatch, queryClient],
  );

  return { signIn: handleSignIn, signOut: handleSignOut };
};

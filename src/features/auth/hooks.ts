import { useSession } from '@/features/session/useSession';
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  login,
  setupMfa,
  registrationOptions,
  registerProvider,
  requestPasswordReset,
  resetPassword,
  verifyOtp,
} from './api/authService';

// Auth writes are mutations. They never retry automatically (a repeated OTP
// verification can burn the code) and never show UI themselves — screens decide
// the feedback.

export const useLogin = () => useMutation({ mutationFn: login, gcTime: 0 });
export const useSetupMfa = () => useMutation({ mutationFn: setupMfa, gcTime: 0 });
export const useRegistrationOptions = (countryId?: string) =>
  useQuery({
    queryKey: ['registration', countryId ?? 'countries'],
    queryFn: () => registrationOptions(countryId),
    enabled: countryId !== '',
  });

export const useVerifyOtp = () => useMutation({ mutationFn: verifyOtp });

export const useRequestPasswordReset = () => useMutation({ mutationFn: requestPasswordReset });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });

export const useRegisterProvider = () => useMutation({ gcTime: 0, mutationFn: registerProvider });

export const useProviderLogin = () => {
  const { signIn } = useSession();
  return useMutation({
    gcTime: 0,
    mutationFn: login,
    onSuccess: signIn,
  });
};

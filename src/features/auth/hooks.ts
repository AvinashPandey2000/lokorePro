import { useMutation } from '@tanstack/react-query';

import {
  login,
  registerProvider,
  requestPasswordReset,
  resetPassword,
  verifyOtp,
} from './api/authService';

// Auth writes are mutations. They never retry automatically (a repeated OTP
// verification can burn the code) and never show UI themselves — screens decide
// the feedback.

export const useLogin = () => useMutation({ mutationFn: login });

export const useVerifyOtp = () => useMutation({ mutationFn: verifyOtp });

export const useRequestPasswordReset = () => useMutation({ mutationFn: requestPasswordReset });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });

export const useRegisterProvider = () => useMutation({ mutationFn: registerProvider });

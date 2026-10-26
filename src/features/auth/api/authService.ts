import { ENDPOINTS } from '@/core/api/endpoints';
import { getJson, postJson } from '@/core/api/client';
import { mockRequest } from '@/core/api/mockTransport';
import { env } from '@/core/config/env';

import { extractSession } from '../model';
import type {
  AuthResponseBody,
  AuthSession,
  ForgotPasswordInput,
  LoginInput,
  ProviderAccount,
  RegisterProviderInput,
} from '../model';

// Identity operations. In `EXPO_PUBLIC_AUTH_MODE=mock` (the default until the
// identity flow is signed off) each operation resolves without a network call,
// reproducing the UI-only flow the app shipped with: any valid-looking input and
// any 6-digit code are accepted, and no token is issued. `live` calls the real
// gateway endpoints.

const isLive = (): boolean => env.authMode === 'live';

export const login = async ({ identifier, password }: LoginInput): Promise<AuthSession> => {
  if (!isLive()) return mockRequest(() => ({ token: null, userId: null }));
  const isEmail = identifier.includes('@');
  const body = await postJson<AuthResponseBody>(ENDPOINTS.LOGIN, {
    ...(isEmail ? { email: identifier } : { mobile: identifier }),
    password,
  });
  return extractSession(body);
};

export const verifyOtp = async (otp: string): Promise<AuthSession> => {
  if (!isLive()) return mockRequest(() => ({ token: null, userId: null }));
  return extractSession(await postJson<AuthResponseBody>(ENDPOINTS.VERIFY_OTP, { otp }));
};

export const requestPasswordReset = async (input: ForgotPasswordInput): Promise<void> => {
  if (!isLive()) return mockRequest(() => undefined);
  await postJson<unknown>(ENDPOINTS.FORGOT_PASSWORD, input);
};

export const resetPassword = async (password: string): Promise<void> => {
  if (!isLive()) return mockRequest(() => undefined);
  await postJson<unknown>(ENDPOINTS.RESET_PASSWORD, { password });
};

export const registerProvider = async (input: RegisterProviderInput): Promise<void> => {
  if (!isLive()) return mockRequest(() => undefined);
  await postJson<unknown>(ENDPOINTS.PROVIDER_REGISTER, input);
};

export const getMyAccount = (): Promise<ProviderAccount> => getJson<ProviderAccount>(ENDPOINTS.MY_PROFILE);

export const changePassword = (input: { oldPassword: string; newPassword: string }): Promise<void> =>
  postJson<void>(ENDPOINTS.CHANGE_PASSWORD, input);

/** Registers this device's FCM/APNs token so the backend can push to it. */
export const registerPushToken = async (pushToken: string): Promise<void> => {
  if (!isLive()) return;
  // The field keeps its historical name: the backend contract expects `fcmToken`.
  await postJson<unknown>(ENDPOINTS.REGISTER_PUSH_TOKEN, { fcmToken: pushToken });
};

export const logoutRemote = async (): Promise<void> => {
  if (!isLive()) return;
  await postJson<unknown>(ENDPOINTS.LOGOUT, {});
};

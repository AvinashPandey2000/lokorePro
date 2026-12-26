import { AppError } from '@/core/api/appError';
import { ENDPOINTS } from '@/core/api/endpoints';
import { getJson, postJson } from '@/core/api/client';
import type { ApiSession } from '@/core/api/session';
import { mockRequest } from '@/core/api/mockTransport';
import { env } from '@/core/config/env';

import { extractSession } from '../model';
import { validProviderPassword } from '../registration';
import type { VerificationDelivery } from '../registration';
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

const invalid = () => new AppError({ kind: 'unknown', message: 'Invalid identity response' });

export const login = async ({
  identifier: email,
  password,
  totpCode,
  secret,
}: LoginInput): Promise<AuthSession> => {
  if (!isLive()) return mockRequest(() => ({ token: null, userId: null }));
  if (!email.includes('@')) throw invalid();
  const credentials = { email, password, ...(totpCode ? { totpCode } : {}) };
  if (secret) {
    const result = await postJson<{ mfaConfigured: boolean }>(ENDPOINTS.MFA_VERIFY, {
      ...credentials,
      secret,
    });
    if (result?.mfaConfigured !== true) throw invalid();
  }
  const body = await postJson<AuthResponseBody>(ENDPOINTS.LOGIN, credentials);
  const roles = body?.account?.roles;
  if (
    !Array.isArray(roles) ||
    !roles.some(role => role === 'HEALTHCARE_PROFESSIONAL' || role === 'Healthcare Professional')
  ) {
    throw new AppError({ kind: 'forbidden', message: 'Provider access required' });
  }
  if (
    typeof body.accessToken !== 'string' ||
    !body.accessToken.trim() ||
    typeof body.account?.id !== 'string' ||
    !body.account.id
  )
    throw invalid();
  return extractSession(body);
};

export const setupMfa = async ({ identifier: email, password }: LoginInput): Promise<string> => {
  const body = await postJson<{ secret: string }>(ENDPOINTS.MFA_SETUP, { email, password });
  if (typeof body?.secret !== 'string' || !body.secret) throw invalid();
  return body.secret;
};

interface Reference {
  isoCode2?: string;
  flag?: string;
  id: string;
  nameFr: string;
  nameEn?: string;
  isActive?: boolean;
}
export const registrationOptions = async (countryId?: string): Promise<Reference[]> => {
  const response = countryId
    ? await getJson<unknown>(ENDPOINTS.PROVIDER_TYPES, { countryId, isActive: true })
    : await getJson<unknown>(ENDPOINTS.COUNTRIES);
  const body = response && typeof response === 'object' && 'body' in response ? response.body : response;
  const items = body && typeof body === 'object' && 'items' in body ? body.items : body;
  if (!Array.isArray(items)) throw invalid();
  return items.filter(
    (item: Reference) =>
      typeof item?.id === 'string' &&
      !!item.id &&
      typeof item.nameFr === 'string' &&
      (!item.nameEn || typeof item.nameEn === 'string') &&
      item.isActive !== false,
  );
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

export const registerProvider = async (input: RegisterProviderInput): Promise<VerificationDelivery> => {
  if (!isLive()) return mockRequest(() => 'unknown' as const);
  const { countryCode, providerTypeId, countryId, email, firstName, lastName, password } = input;
  if (
    !countryCode ||
    !input.phone.startsWith(countryCode) ||
    !providerTypeId ||
    !countryId ||
    !validProviderPassword(password)
  )
    throw invalid();
  const phone = { countryCode, number: input.phone.slice(countryCode.length) };
  const response = await postJson<{ id: string; status: string; emailVerificationSent?: boolean }>(ENDPOINTS.PROVIDER_REGISTER, {
    countryId,
    providerTypeId,
    email,
    password,
    firstName,
    lastName,
    phone,
  });
  if (!response?.id || response.status !== 'PENDING') throw invalid();
  if (typeof response.emailVerificationSent !== 'boolean') return 'unknown';
  return response.emailVerificationSent ? 'sent' : 'failed';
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

/** Revokes the given session, which is already gone from this device. */
export const logoutRemote = async ({ token, refreshToken }: ApiSession): Promise<void> => {
  if (!isLive()) return;
  await postJson<unknown>(ENDPOINTS.LOGOUT, refreshToken ? { refreshToken } : {}, {
    headers: { Authorization: 'Bearer ' + token },
  });
};

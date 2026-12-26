// Auth domain types and pure helpers.

export type OtpIntent = 'login' | 'forgot' | 'signup';

export const isOtpIntent = (value: unknown): value is OtpIntent =>
  value === 'login' || value === 'forgot' || value === 'signup';

export type LoginMethod = 'email' | 'phone';

export interface LoginInput {
  /** Email address or international phone number. */
  identifier: string;
  password: string;
  /** Keep the session across restarts. */
  persist: boolean;
  totpCode?: string;
  secret?: string;
}

export interface ForgotPasswordInput {
  email?: string;
  mobile?: string;
}

export interface RegisterProviderInput {
  email: string;
  phone: string;
  password: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  countryId?: string;
  providerTypeId?: string;
  countryCode?: string;
  gender?: 'male' | 'female';
  /** Calendar date `YYYY-MM-DD`. */
  dateOfBirth?: string;
}

export interface AuthSession {
  token: string | null;
  userId: string | null;
  refreshToken?: string | null;
}

/** Shapes the gateway has used for the token over time. */
export interface AuthResponseBody {
  account?: { id?: string; roles?: string[] };
  accessToken?: string;
  refreshToken?: string;
  apiToken?: string;
  token?: string;
  userId?: string;
  id?: string;
  _id?: string;
}

/**
 * `accessToken` is where the gateway puts it today; the others are kept for the
 * older response shapes the client was written against.
 */
export const extractSession = (body: AuthResponseBody | null | undefined): AuthSession => ({
  token: body?.accessToken || body?.apiToken || body?.token || null,
  userId: body?.account?.id || body?.userId || body?.id || body?._id || null,
  ...(body?.refreshToken ? { refreshToken: body.refreshToken } : {}),
});

export interface ProviderAccount {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

export const PASSWORD_STRENGTH_STEPS = 4;

/**
 * 0–4 hint shown under a new password: one point each for meeting the minimum length, a digit,
 * a letter and a symbol. Guidance only — `validatePassword` decides validity.
 */
export const passwordStrength = (password: string, minLength = 8): number =>
  [password.length >= minLength, /\d/.test(password), /[A-Za-z]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean)
    .length;

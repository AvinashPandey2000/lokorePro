// Single source of truth for every value that comes from `.env`.
//
// Expo inlines `process.env.EXPO_PUBLIC_*` at build time, and only when the key
// is written out literally — `process.env[key]` is never replaced. That is why
// each key is read by name below instead of through a lookup helper.
//
// A missing required key throws in release builds: a misconfigured binary dies
// at startup where CI and QA see it, rather than producing `undefined/auth/login`
// in a user's hands. In development it only logs.
//
// Everything here ships inside the app bundle and is therefore PUBLIC.

export type AppEnvironment = 'production' | 'staging' | 'development';
export type AuthMode = 'mock' | 'live';

const required = (name: string, value: string | undefined): string => {
  if (value && !/^https:\/\/[^\s/?#@\\]+(?:[/?#]|$)/i.test(value)) {
    throw new Error('[env] Expected an HTTPS endpoint for ' + name);
  }
  if (value) {
    return value;
  }
  const message =
    `[env] Missing required configuration: ${name}. Copy .env.example to .env, ` +
    'fill it in, and restart Metro with `npx expo start --clear`.';
  if (!__DEV__) {
    throw new Error(message);
  }
  console.error(message);
  return '';
};

/** A key that is present but blank reads as `''`; blank and absent mean the same thing. */
const optional = (value: string | undefined, fallback = ''): string => value || fallback;

/** Trailing slashes would double up against the leading `/` of every endpoint path. */
const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

const parseAppEnv = (value: string): AppEnvironment =>
  value === 'staging' || value === 'development' ? value : 'production';

const parseAuthMode = (value: string): AuthMode => (value === 'live' ? 'live' : 'mock');

const parseMinutes = (value: string): number => {
  const minutes = Number(value);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
};

export const env = {
  apiBaseUrl: trimTrailingSlash(
    required('EXPO_PUBLIC_API_BASE_URL', process.env.EXPO_PUBLIC_API_BASE_URL),
  ),
  imageBaseUrl: trimTrailingSlash(
    required('EXPO_PUBLIC_IMAGE_BASE_URL', process.env.EXPO_PUBLIC_IMAGE_BASE_URL),
  ),
  sentryDsn: optional(process.env.EXPO_PUBLIC_SENTRY_DSN),
  appEnv: parseAppEnv(optional(process.env.EXPO_PUBLIC_APP_ENV, 'production')),
  appCountry: optional(process.env.EXPO_PUBLIC_APP_COUNTRY, 'BF'),
  iosAppStoreId: optional(process.env.EXPO_PUBLIC_IOS_APP_STORE_ID),
  idleLogoutMinutes: parseMinutes(optional(process.env.EXPO_PUBLIC_IDLE_LOGOUT_MINUTES, '15')),
  // Not a secret: the same passphrase ships in the web bundle, and every client
  // needs it to read any gateway response at all.
  cryptoSecret: optional(process.env.EXPO_PUBLIC_CRYPTO_SECRET, 'loktore@08$08#2022'),
  authMode: parseAuthMode(optional(process.env.EXPO_PUBLIC_AUTH_MODE, 'mock')),
} as const;

export type Env = typeof env;

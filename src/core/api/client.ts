import axios from 'axios';
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

import { uuid } from '@/utils/uuid';
import { env } from '../config/env';
import { logger } from '../logging/logger';
import { AppError, toAppError } from './appError';
import { decodeResponseBody } from './crypto';
import { getXsrfToken, isSafeMethod, XSRF_HEADER_NAME } from './csrf';
import { ENDPOINTS, providerEndpoints } from './endpoints';
import { getApiSession, notifyUnauthorized, replaceApiTokens } from './session';
import type { ApiSession } from './session';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    /** Set on the single replay that follows a token refresh. */
    authRetried?: boolean;
  }
}

// The one shared API client (FUNCTIONALITY_RULES §7). Services call the typed
// helpers at the bottom; nothing else in the app talks to axios.

// A request with no timeout hangs forever on a dead connection — the spinner
// never stops and the user cannot tell a slow network from a wedged one.
const REQUEST_TIMEOUT_MS = 30_000;

// eslint-disable-next-line import/no-named-as-default-member -- the instance factory lives on the default export
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: REQUEST_TIMEOUT_MS,
});

if (__DEV__ && !env.apiBaseUrl) {
  console.error(
    '[api] EXPO_PUBLIC_API_BASE_URL is empty — every request will go to a host-less ' +
      'relative URL and fail as a network error. Set it in .env and restart Metro.',
  );
}

/**
 * Latched once a 401 has triggered sign-out, so the other in-flight requests
 * failing on the same expired token do not each trigger another sign-out.
 * Re-armed as soon as a request goes out with a token again.
 */
let isHandlingUnauthorized = false;

/** The envelope every gateway response is wrapped in, once decoded. */
export interface ApiEnvelope<T> {
  status?: boolean;
  body?: T;
  message?: string;
  errorCode?: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// The gateway can wrap the upstream API envelope after decryption. Unwrap
// only a successful outer layer, before checking the upstream business status.
function decodeGatewayResponse(raw: unknown): unknown {
  const outer = decodeResponseBody(raw);
  if (!isRecord(outer) || outer.status !== true) return outer;
  const inner = outer.body;
  if (
    isRecord(inner) &&
    typeof inner.status === 'boolean' &&
    ('body' in inner || (inner.status === false && 'errorCode' in inner))
  ) {
    return inner;
  }
  return outer;
}

// Provider 401s also cover an inactive profile or a missing gateway account
// header. Let Identity decide whether the session is actually expired.
let identityCheck: { authorization: string; result: Promise<string> } | undefined;

const verifyIdentity = (authorization: string): Promise<string> => {
  if (identityCheck?.authorization === authorization) return identityCheck.result;
  const result = getJson<unknown>(ENDPOINTS.MY_PROFILE)
    .then(account => {
      if (!isRecord(account) || typeof account.id !== 'string' || !account.id) {
        throw new AppError({ kind: 'unknown', message: 'Invalid account response' });
      }
      return account.id;
    })
    .finally(() => {
      if (identityCheck?.result === result) identityCheck = undefined;
    });
  identityCheck = { authorization, result };
  return result;
};

// Access tokens are short-lived. One refresh is shared by every request that
// failed on the same token, because the server retires a refresh token on use.
let refresh: { token: string; result: Promise<void> } | undefined;
/** Earlier access tokens of the current session, so late 401s can be replayed. */
let rotated = { current: '', previous: new Set<string>() };

const refreshSession = ({ token, refreshToken }: ApiSession): Promise<void> => {
  if (refresh?.token === token) return refresh.result;
  const result = postJson<unknown>(ENDPOINTS.REFRESH_TOKEN, { refreshToken })
    .then(async body => {
      if (
        !isRecord(body) ||
        typeof body.accessToken !== 'string' || !body.accessToken ||
        typeof body.refreshToken !== 'string' || !body.refreshToken
      ) {
        throw new AppError({ kind: 'unknown', message: 'Invalid refresh response' });
      }
      const next = { token: body.accessToken, refreshToken: body.refreshToken };
      if (!(await replaceApiTokens(token, next))) {
        throw new AppError({ kind: 'cancelled', message: 'Session changed' });
      }
      const previous = rotated.current === token ? rotated.previous : new Set<string>();
      rotated = { current: next.token, previous: previous.add(token) };
    })
    .finally(() => {
      if (refresh?.result === result) refresh = undefined;
    });
  refresh = { token, result };
  return result;
};

const isRotatedFrom = (sent: string, current: string | undefined): boolean =>
  current !== undefined && rotated.current === current && rotated.previous.has(sent);

/** A rejected refresh token ends the session. An outage must not. */
const isRefreshRejected = (error: unknown): boolean =>
  error instanceof AppError && ['unauthorized', 'forbidden', 'validation'].includes(error.kind);

const isProviderPath = (path: string | undefined): boolean =>
  path !== undefined &&
  (path.startsWith(providerEndpoints.prefix) ||
    path.startsWith(providerEndpoints.management) ||
    path === providerEndpoints.sites);

// A 401 is refused before it is processed, so replaying it once is safe even
// for a booking. The request interceptor attaches the new token.
const replay = (config: InternalAxiosRequestConfig) => apiClient.request({ ...config, authRetried: true } as AxiosRequestConfig);

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    config.headers.delete('x-account-id');
    // RN's XHR enables native cookies by default. Password login starts a
    // new session and must not inherit a previous account's credentials.
    if (config.url === ENDPOINTS.LOGIN || config.url === ENDPOINTS.REFRESH_TOKEN) {
      config.withCredentials = false;
      config.headers.delete('Authorization');
      config.headers.delete('Cookie');
      config.headers.setContentType('application/json');
      return config;
    }

    // Sign-out revokes the session it was given, never a newer one.
    if (config.url === ENDPOINTS.LOGOUT) {
      config.withCredentials = false;
      config.headers.setContentType('application/json');
      return config;
    }

    const session = await getApiSession();
    if (session) {
      const authorization = 'Bearer ' + session.token;
      config.headers.Authorization = authorization;
      if (config.url?.startsWith(providerEndpoints.prefix)) {
        // Legacy installs have only a token. Resolve its owner via Identity.
        let id = session.accountId;
        if (!id) {
          id = await verifyIdentity(authorization);
          if ((await getApiSession())?.token !== session.token) {
            throw new AppError({ kind: 'cancelled', message: 'Session changed' });
          }
        }
        if (!uuid(id)) {
          throw new AppError({ kind: 'providerAccess', message: 'Invalid provider account' });
        }
        config.headers.set('x-account-id', id);
      }
      isHandlingUnauthorized = false;
    }

    // Default to JSON, but never clobber a Content-Type the caller set.
    if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    // Axios builds the multipart boundary itself; a hand-written
    // `multipart/form-data` header omits it and the server cannot parse the
    // body. Drop it so axios re-adds the full value.
    const contentType = config.headers['Content-Type'];
    if (
      typeof contentType === 'string' &&
      contentType.startsWith('multipart/form-data') &&
      !contentType.includes('boundary')
    ) {
      delete config.headers['Content-Type'];
    }

    if (!isSafeMethod(config.method)) {
      const xsrfToken = await getXsrfToken();
      if (xsrfToken) {
        config.headers[XSRF_HEADER_NAME] = xsrfToken;
      }
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(toAppError(error)),
);

apiClient.interceptors.response.use(
  (response) => {
    response.data = decodeGatewayResponse(response.data);

    // A 2xx carrying `status: false` is still a failure — reject it through the
    // same AppError path so callers have one shape to handle.
    const envelope = response.data;
    if (isRecord(envelope) && envelope.status === false) {
      // The backend rejected the request on business rules (wrong OTP, taken
      // email…), so its wording is what the user needs to see.
      const message = typeof envelope.message === 'string' && envelope.message.trim()
        ? envelope.message
        : 'Something went wrong. Please try again.';
      return Promise.reject(
        new AppError({
          kind: 'validation',
          message,
          status: response.status,
          code: typeof envelope.errorCode === 'string' ? envelope.errorCode : undefined,
        }),
      );
    }
    return response;
  },
  async (error: AxiosError) => {
    const status = error.response?.status;

    // Decode the error body too, or the user would see base64 instead of the
    // backend's "Invalid credentials". A decode failure must not mask the status.
    if (error.response) {
      try {
        error.response.data = decodeGatewayResponse(error.response.data);
      } catch {
        // Leave the raw body; toAppError falls back to a generic message.
      }
    }

    const authorization = error.config?.headers?.Authorization;
    if (status === 401 && typeof authorization === 'string') {
      const config = error.config;
      const sent = authorization.replace(/^Bearer /, '');
      const session = await getApiSession();
      if (sent !== session?.token) {
        if (config && !config.authRetried && isRotatedFrom(sent, session?.token)) return replay(config);
        throw new AppError({ kind: 'cancelled', message: 'Session changed' });
      }
      if (isProviderPath(config?.url)) {
        // These routes also answer 401 for an inactive profile. Identity
        // decides, and refreshes an expired token while doing so.
        if (config && !config.authRetried) {
          await verifyIdentity(authorization);
          if (isRotatedFrom(sent, (await getApiSession())?.token)) return replay(config);
        }
        throw new AppError({ kind: 'providerAccess', status, message: 'Provider access unavailable' });
      }
      if (config && !config.authRetried && session.refreshToken && !config.url?.includes('/auth/')) {
        let refreshed = true;
        try {
          await refreshSession(session);
        } catch (refreshError) {
          if (!isRefreshRejected(refreshError)) throw refreshError;
          refreshed = false;
        }
        if (refreshed) return replay(config);
      }
    }

    // Login challenges and centre permissions do not expire a session.
    if (status === 401 && !error.config?.url?.includes('/auth/') && !isHandlingUnauthorized) {
      isHandlingUnauthorized = true;
      notifyUnauthorized();
    }

    let appError = toAppError(error);
    // A centre permission denial is not an expired session.
    if (appError.kind === 'forbidden' && isProviderPath(error.config?.url)) {
      const { message, code } = appError;
      appError = new AppError({ kind: 'providerAccess', status, message, code, cause: error });
    }
    if (__DEV__ && error.config?.url === ENDPOINTS.LOGIN && status === 401) {
      const code = appError.code;
      const reason = code === 'INVALID_CREDENTIALS' || code === 'AUTH_FAILED' ? code : 'UNCLASSIFIED';
      logger.info('[auth] login rejected', { reason });
    }
    if (appError.kind !== 'cancelled') {
      logger.warn('[api] request failed', { kind: appError.kind, status: appError.status });
    }
    return Promise.reject(appError);
  },
);

/** Test hook: re-arms the single-flight unauthorized latch. */
export const resetUnauthorizedLatch = (): void => {
  isHandlingUnauthorized = false;
};

/**
 * Returns the envelope's `body`. A response without an envelope is returned
 * as-is, because a few endpoints answer with the bare payload.
 */
export const unwrapEnvelope = <T>(data: unknown): T => {
  if (isRecord(data) && 'body' in data) {
    return data.body as T;
  }
  return data as T;
};

type RequestOptions = Pick<AxiosRequestConfig, 'signal' | 'headers'>;

/** Drops `undefined` query params so they are not sent as the string "undefined". */
const cleanParams = (params: Record<string, unknown> | undefined): Record<string, unknown> | undefined => {
  if (!params) return undefined;
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));
};

export const getJson = async <T>(
  url: string,
  params?: Record<string, unknown>,
  options: RequestOptions = {},
): Promise<T> => {
  const response = await apiClient.get<unknown>(url, { ...options, params: cleanParams(params) });
  return unwrapEnvelope<T>(response.data);
};

export const postJson = async <T>(url: string, body: unknown, options: RequestOptions = {}): Promise<T> => {
  const response = await apiClient.post<unknown>(url, body, options);
  return unwrapEnvelope<T>(response.data);
};

export const putJson = async <T>(url: string, body: unknown, options: RequestOptions = {}): Promise<T> => {
  const response = await apiClient.put<unknown>(url, body, options);
  return unwrapEnvelope<T>(response.data);
};

export const patchJson = async <T>(url: string, body: unknown, options: RequestOptions = {}): Promise<T> => {
  const response = await apiClient.patch<unknown>(url, body, options);
  return unwrapEnvelope<T>(response.data);
};

export const deleteJson = async <T>(url: string, options: RequestOptions = {}): Promise<T> => {
  const response = await apiClient.delete<unknown>(url, options);
  return unwrapEnvelope<T>(response.data);
};

export { AppError };

import axios from 'axios';
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

import { env } from '../config/env';
import { logger } from '../logging/logger';
import { AppError, toAppError } from './appError';
import { decodeResponseBody } from './crypto';
import { getXsrfToken, isSafeMethod, XSRF_HEADER_NAME } from './csrf';
import { getSessionToken, notifyUnauthorized } from './session';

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
 * Latched once a 401/403 has triggered sign-out, so the other in-flight requests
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

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getSessionToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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
    // Every body arrives AES-encrypted (see `crypto.ts`). Decoding here means
    // no caller ever has to know.
    response.data = decodeResponseBody(response.data);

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
        error.response.data = decodeResponseBody(error.response.data);
      } catch {
        // Leave the raw body; toAppError falls back to a generic message.
      }
    }

    if ((status === 401 || status === 403) && !isHandlingUnauthorized) {
      isHandlingUnauthorized = true;
      notifyUnauthorized();
    }

    const appError = toAppError(error);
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

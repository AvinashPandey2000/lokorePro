// The one error shape every failed request is normalised into before it leaves
// the API client (FUNCTIONALITY_RULES §7). Screens never branch on axios' error
// shape — only on `kind`.
//
// It stays a real `Error` subclass: a genuine stack trace makes a failed request
// traceable to its call site, and Sentry groups these as exceptions instead of
// one "non-error captured" bucket. Axios' own `.message` is the transport string
// ("Request failed with status code 422"), never the backend's, which is why the
// message is re-derived here.
//
// A leaf module: it imports nothing from the app, so the interceptors can use it
// without creating an api → store import cycle.

export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'providerAccess'
  | 'notFound'
  | 'rateLimited'
  | 'server'
  | 'cancelled'
  | 'unknown';

export interface AppErrorInit {
  kind: AppErrorKind;
  /** Safe-to-show text. Backend wording is kept only for validation errors. */
  message: string;
  status?: number;
  /** Backend machine code such as `OTP_EXPIRED`, when present. */
  code?: string;
  fieldErrors?: Record<string, string>;
  retryAfterMs?: number;
  /** Technical cause for diagnostics. Never shown to users. */
  cause?: unknown;
}

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly fieldErrors?: Record<string, string>;
  readonly retryAfterMs?: number;
  readonly cause?: unknown;

  constructor({ kind, message, status, code, fieldErrors, retryAfterMs, cause }: AppErrorInit) {
    super(message);
    this.name = 'AppError';
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.retryAfterMs = retryAfterMs;
    this.cause = cause;
    // Without this the prototype chain breaks when downlevelled and
    // `instanceof AppError` silently returns false.
    Object.setPrototypeOf(this, AppError.prototype);
  }

  /** True when the session is gone, not when this one request was bad. */
  get isUnauthorized(): boolean {
    return this.kind === 'unauthorized' || this.kind === 'forbidden';
  }

  /** True when the request never reached the server. */
  get isConnectivity(): boolean {
    return this.kind === 'network' || this.kind === 'timeout';
  }

  /** Transient failures worth an automatic retry. */
  get isRetryable(): boolean {
    return this.isConnectivity || this.kind === 'server';
  }
}

export const isAppError = (value: unknown): value is AppError => value instanceof AppError;

/** i18n keys for the user-facing message of each kind (see `core/i18n`). */
export const APP_ERROR_MESSAGE_KEYS: Record<AppErrorKind, string> = {
  network: 'errors.network',
  timeout: 'errors.timeout',
  validation: 'errors.validation',
  unauthorized: 'errors.sessionExpired',
  forbidden: 'errors.sessionExpired',
  providerAccess: 'errors.providerAccess',
  notFound: 'errors.notFound',
  rateLimited: 'errors.rateLimited',
  server: 'errors.server',
  cancelled: 'errors.unknown',
  unknown: 'errors.unknown',
};

type BackendErrorBody = {
  message?: unknown;
  error?: unknown;
  errorCode?: unknown;
  errors?: unknown;
};

type AxiosLikeError = {
  code?: string;
  message?: string;
  response?: { status?: number; data?: unknown; headers?: unknown };
};

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Field messages come as `{ errors: { email: 'taken' } }` or, Laravel-style,
 * `{ errors: { email: ['taken'] } }`.
 */
const readFieldErrors = (body: BackendErrorBody | undefined): Record<string, string> | undefined => {
  if (!isRecord(body?.errors)) {
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(body.errors)) {
    const message = asString(Array.isArray(value) ? value[0] : value);
    if (message) {
      result[key] = message;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
};

const readRetryAfterMs = (headers: unknown): number | undefined => {
  if (!isRecord(headers)) {
    return undefined;
  }
  const raw = headers['retry-after'] ?? headers['Retry-After'];
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : undefined;
};

export const kindForStatus = (status: number | undefined): AppErrorKind => {
  if (status === undefined) return 'unknown';
  if (status === 400 || status === 409 || status === 422) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 429) return 'rateLimited';
  if (status >= 500) return 'server';
  return 'unknown';
};

/**
 * Converts anything a rejected request can carry into an `AppError`.
 * Never throws — a malformed error body must not mask the original failure.
 */
export const toAppError = (error: unknown): AppError => {
  if (isAppError(error)) {
    return error;
  }

  const axiosError: AxiosLikeError = isRecord(error) ? (error as AxiosLikeError) : {};

  if (axiosError.code === 'ERR_CANCELED') {
    return new AppError({ kind: 'cancelled', message: 'Request cancelled', cause: error });
  }

  // No response at all: the request never completed. Distinguish a timeout from
  // being offline so the UI can offer the right recovery.
  if (!axiosError.response) {
    const timedOut = axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT';
    return new AppError({
      kind: timedOut ? 'timeout' : 'network',
      message: timedOut
        ? 'The server took too long to respond. Please try again.'
        : 'Could not reach the server. Check your internet connection.',
      cause: error,
    });
  }

  const { status, data, headers } = axiosError.response;
  const body: BackendErrorBody | undefined = isRecord(data) ? data : undefined;

  return new AppError({
    kind: kindForStatus(status),
    message:
      asString(body?.message) ??
      asString(body?.error) ??
      asString(typeof data === 'string' ? data : undefined) ??
      'Something went wrong. Please try again.',
    status,
    code: asString(body?.errorCode),
    fieldErrors: readFieldErrors(body),
    retryAfterMs: readRetryAfterMs(headers),
    cause: error,
  });
};

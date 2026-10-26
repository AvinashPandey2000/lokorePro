import { addBreadcrumb, captureException, captureMessage } from './crashReporting';

// Every log in `src/` goes through here, for two production reasons:
//
//   1. `console.*` writes to the native device log, readable by anything with a
//      USB cable. In an app that handles patient data that is a disclosure
//      channel, so values are redacted before anything is printed.
//   2. In release builds the console is silent; warn/error go to Sentry instead
//      (breadcrumb / captured exception) after `scrubSentryEvent`.

const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'confirmpassword',
  'currentpassword',
  'oldpassword',
  'otp',
  'pin',
  'token',
  'pushtoken',
  'fcmtoken',
  'accesstoken',
  'refreshtoken',
  'apitoken',
  'authorization',
  'secret',
]);

const REDACTED_VALUE = '***';

/** Axios attaches `config`/`response` to its errors; plain Errors do not. */
type MaybeAxiosError = Error & { config?: unknown; response?: unknown };

export const redact = (value: unknown, seen: WeakSet<object> = new WeakSet()): unknown => {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, seen));
  }
  if (value instanceof Error) {
    const err = value as MaybeAxiosError;
    return {
      name: err.name,
      message: err.message,
      stack: err.stack,
      config: redact(err.config, seen),
      response: redact(err.response, seen),
    };
  }
  return Object.entries(value).reduce<Record<string, unknown>>((acc, [key, nested]) => {
    const normalizedKey = key.replace(/[^a-zA-Z]/g, '').toLowerCase();
    acc[key] = SENSITIVE_KEYS.has(normalizedKey) ? REDACTED_VALUE : redact(nested, seen);
    return acc;
  }, {});
};

/**
 * Splits log arguments into a message and structured data. Sentry's scrubber is
 * key-based, so objects must stay objects rather than be flattened into text.
 */
const splitArgs = (args: unknown[]): { message: string; data?: Record<string, unknown> } => {
  const messageParts: string[] = [];
  const data: Record<string, unknown> = {};
  args.forEach((arg, index) => {
    if (arg instanceof Error) {
      messageParts.push(arg.message);
    } else if (typeof arg === 'string') {
      messageParts.push(arg);
    } else {
      data[`arg${index}`] = redact(arg);
    }
  });
  return {
    message: messageParts.join(' '),
    data: Object.keys(data).length > 0 ? data : undefined,
  };
};

// Jest defines `jest` in every module it transforms; the app bundle has no such
// global. Logging under test would bury real test output.
const isTestEnv = typeof jest !== 'undefined';

const printToConsole = (method: 'log' | 'info' | 'warn' | 'error', args: unknown[]): void => {
  if (!__DEV__ || isTestEnv) {
    return;
  }
  console[method](...args.map((arg) => redact(arg)));
};

/** Verbose, dev-only. Never reaches Sentry. */
const log = (...args: unknown[]): void => printToConsole('log', args);

const info = (...args: unknown[]): void => printToConsole('info', args);

/** Unexpected but recoverable. A Sentry breadcrumb in release. */
const warn = (...args: unknown[]): void => {
  printToConsole('warn', args);
  if (!__DEV__) {
    const { message, data } = splitArgs(args);
    addBreadcrumb({ category: 'logger', level: 'warning', message, data });
  }
};

/** A genuine failure. A captured Sentry exception in release. */
const error = (...args: unknown[]): void => {
  printToConsole('error', args);
  if (!__DEV__) {
    const thrown = args.find((arg): arg is Error => arg instanceof Error);
    const { message, data } = splitArgs(args);
    if (thrown) {
      captureException(thrown, { message, ...data });
    } else {
      captureMessage(message, data);
    }
  }
};

export const logger = { log, info, warn, error };

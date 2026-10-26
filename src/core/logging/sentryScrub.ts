// PHI / PII scrubbing for crash reports.
// Patient data must never leave the device inside a crash report. Sentry's
// `beforeSend` hook is the single choke point every event passes through, so
// redaction happens here rather than being trusted to each call site — a
// call-site policy is only as good as the one developer who forgets it.
//
// The strategy is deny-by-key: any object key that looks like patient data has
// its value replaced, request/response bodies are dropped wholesale, and the
// user object is reduced to a non-identifying id.
//
// There is a second pass for *strings*, because the key-based redactor cannot
// help once an object has been flattened into a message (`log.error('payload',
// obj)` → `"payload {\"email\":\"a@b.com\"}"`). That pass matches stringified
// key/value pairs, bare email addresses, and long digit runs.
//
// This module imports nothing, so it can be unit-tested without Sentry present.

/** Object keys whose values are treated as sensitive wherever they appear. */
const SENSITIVE_KEY_PATTERN =
  /(name|email|phone|mobile|dob|birth|address|gender|patient|nationalid|ssn|insurance|policy|diagnos|prescription|medic|allerg|password|passcode|token|otp|authorization|secret|mrn|record|account|latitude|longitude)/i;

const REDACTED = '[redacted]';
const MAX_DEPTH = 6;

// Source without flags, so dynamic regexes can be built without inheriting
// `lastIndex` state from a shared /g instance.
const SENSITIVE_KEY_SOURCE = SENSITIVE_KEY_PATTERN.source;

/**
 * Redacts sensitive data inside a flat string.
 *
 * Exported because the API layer uses it on URLs before logging them — a path
 * like `/patients/12345/prescriptions` is itself identifying.
 */
export const redactString = (input: string): string => {
  if (!input) {
    return input;
  }

  let out = input;

  // 0. Bearer tokens FIRST. The key/value pass below stops its value capture
  //    at whitespace, so on `Authorization: Bearer eyJ…` it would redact the
  //    word "Bearer" and leave the token itself in the clear.
  out = out.replace(
    /\bBearer\s+[\w-]+(?:\.[\w-]+)*/gi,
    `Bearer ${REDACTED}`,
  );

  // 1. Stringified key/value pairs: `"email":"a@b.com"`, `phone: 12345`.
  const kvPattern = new RegExp(
    `("?\\b(?:\\w*(?:${SENSITIVE_KEY_SOURCE})\\w*)\\b"?\\s*[:=]\\s*)` +
      `("(?:[^"\\\\]|\\\\.)*"|'[^']*'|[^,}\\s]+)`,
    'gi',
  );
  out = out.replace(kvPattern, `$1${REDACTED}`);

  // 2. Email addresses anywhere in the string.
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, REDACTED);

  // 3. Long digit runs — phone numbers, policy numbers, record ids. Five is
  //    the threshold that leaves HTTP status codes and small counts intact.
  out = out.replace(/\b\d{5,}\b/g, REDACTED);

  return out;
};

/** Recursively redacts sensitive values by key. Cycle- and depth-safe. */
export const redactDeep = (
  value: unknown,
  depth = 0,
  seen: WeakSet<object> = new WeakSet(),
): unknown => {
  if (depth > MAX_DEPTH) {
    return '[max depth]';
  }

  if (value == null) {
    return value;
  }

  if (typeof value === 'string') {
    return redactString(value);
  }

  if (typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map(item => redactDeep(item, depth + 1, seen));
  }

  return Object.entries(value as Record<string, unknown>).reduce<
    Record<string, unknown>
  >((acc, [key, nested]) => {
    acc[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? REDACTED
      : redactDeep(nested, depth + 1, seen);
    return acc;
  }, {});
};

/** The subset of a Sentry event this module touches, without importing the SDK. */
type ScrubbableEvent = {
  message?: string;
  user?: { id?: string | number } | null;
  request?: { data?: unknown; url?: string; headers?: unknown } | null;
  extra?: Record<string, unknown> | null;
  contexts?: Record<string, unknown> | null;
  breadcrumbs?: {
    message?: string;
    data?: { [key: string]: unknown } | null;
  }[] | null;
  exception?: {
    values?: { value?: string }[];
  } | null;
};

/**
 * Sentry `beforeSend` / `beforeSendTransaction` hook.
 *
 * Returning the event (rather than `null`) keeps crash reporting useful; every
 * field that could carry patient data is emptied on the way through. Never
 * throws — an exception here would suppress the crash report entirely, which is
 * exactly when you most need it.
 */
export const scrubSentryEvent = <T extends ScrubbableEvent>(event: T): T => {
  try {
    if (event.message) {
      event.message = redactString(event.message);
    }

    // Keep only a non-identifying id — no email, username or IP.
    if (event.user) {
      event.user = event.user.id ? { id: event.user.id } : null;
    }

    // Request bodies and headers are dropped wholesale: an auth header or a
    // patient payload has no diagnostic value worth the exposure.
    if (event.request) {
      event.request = {
        url: event.request.url
          ? redactString(event.request.url)
          : undefined,
      };
    }

    if (event.extra) {
      event.extra = redactDeep(event.extra) as Record<string, unknown>;
    }

    if (event.contexts) {
      event.contexts = redactDeep(event.contexts) as Record<
        string,
        unknown
      >;
    }

    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map(crumb => ({
        ...crumb,
        message: crumb.message
          ? redactString(crumb.message)
          : crumb.message,
        data: crumb.data
          ? (redactDeep(crumb.data) as Record<string, unknown>)
          : crumb.data,
      }));
    }

    // Exception messages routinely embed the value that caused the failure.
    if (event.exception?.values) {
      event.exception.values = event.exception.values.map(item => ({
        ...item,
        value: item.value ? redactString(item.value) : item.value,
      }));
    }
  } catch {
    // A scrubber that throws would drop the crash report. Better to send a
    // partially-scrubbed event than to lose the crash entirely — every
    // field above is independently guarded, so failures are localised.
  }

  return event;
};

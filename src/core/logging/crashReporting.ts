import * as Sentry from '@sentry/react-native';

import { env } from '../config/env';
import { scrubSentryEvent } from './sentryScrub';

// A thin, always-safe wrapper around @sentry/react-native.
//
// Everything no-ops when `EXPO_PUBLIC_SENTRY_DSN` is empty — the normal state for
// local development. Crash reporting is infrastructure, and infrastructure that
// crashes the app when it is not configured is worse than none at all.
//
// `beforeSend` is the ONLY thing standing between a crash report and a
// patient's data. Do not call Sentry anywhere that bypasses this module.

let initialised = false;

export const isCrashReportingEnabled = (): boolean => initialised;

/** Call once, as early as possible, so errors during the first render are captured. */
export const initCrashReporting = (): void => {
  if (initialised || !env.sentryDsn) {
    return;
  }
  try {
    Sentry.init({
      dsn: env.sentryDsn,
      environment: env.appEnv,
      // Sampled: performance traces on a metered connection cost the user.
      tracesSampleRate: env.appEnv === 'production' ? 0.2 : 1.0,
      sendDefaultPii: false,
      // Console breadcrumbs would re-introduce exactly the unscrubbed strings
      // the logger exists to keep out.
      integrations: (defaults) =>
        defaults.filter(
          (integration) => integration.name !== 'Breadcrumbs' && integration.name !== 'Console',
        ),
      beforeSend: (event) => scrubSentryEvent(event),
      // Network breadcrumbs carry full request URLs, which embed patient and
      // appointment ids.
      beforeBreadcrumb: (crumb) =>
        crumb.category === 'xhr' || crumb.category === 'fetch' ? null : crumb,
    });
    initialised = true;
  } catch (error) {
    console.warn('Sentry init failed; crash reporting is disabled.', error);
  }
};

export const captureException = (error: unknown, context?: Record<string, unknown>): void => {
  if (!initialised) return;
  try {
    Sentry.captureException(error, { extra: context });
  } catch {
    // Reporting a crash must never itself crash the app.
  }
};

export const captureMessage = (message: string, context?: Record<string, unknown>): void => {
  if (!initialised) return;
  try {
    Sentry.captureMessage(message, { level: 'error', extra: context });
  } catch {
    // See above.
  }
};

export const addBreadcrumb = (breadcrumb: {
  category?: string;
  level?: 'warning' | 'info' | 'error';
  message?: string;
  data?: Record<string, unknown>;
}): void => {
  if (!initialised) return;
  try {
    Sentry.addBreadcrumb(breadcrumb);
  } catch {
    // See above.
  }
};

/**
 * Associates crashes with a user by opaque id only. Never pass an email, phone
 * number or name.
 */
export const setCrashReportingUser = (userId: string | null): void => {
  if (!initialised) return;
  try {
    Sentry.setUser(userId ? { id: userId } : null);
  } catch {
    // See above.
  }
};

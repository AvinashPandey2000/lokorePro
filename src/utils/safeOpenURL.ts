import { Linking } from 'react-native';

import { showToast } from '@/core/feedback/toast';
import { t } from '@/core/i18n';

import { getHost, getScheme, isHostInList } from './url';

// `Linking.openURL` has two production problems. It *rejects* when no app can
// handle the scheme (a `tel:` link on a Wi-Fi-only tablet) — an unhandled
// rejection. And it opens whatever scheme it is handed: when the URL comes from
// a backend field that is a vector (`javascript:`, `file://`, `intent://`).
// This helper allow-lists schemes, optionally pins hosts, probes first, and
// shows a toast instead of rejecting.

const ALLOWED_SCHEMES = ['https:', 'http:', 'tel:', 'mailto:', 'sms:'] as const;

export interface SafeOpenOptions {
  /** When set, http(s) URLs must match one of these hosts (or a subdomain). */
  allowedHosts?: readonly string[];
  /** Suppress the user-facing toast on failure (best-effort deep links). */
  silentOnFailure?: boolean;
}

const isSchemeAllowed = (url: string): boolean => {
  const scheme = getScheme(url);
  return scheme !== null && (ALLOWED_SCHEMES as readonly string[]).includes(scheme);
};

const isHostAllowed = (url: string, hosts: readonly string[]): boolean => {
  const host = getHost(url);
  return !!host && isHostInList(host, hosts);
};

const fail = (silent: boolean | undefined, titleKey: string): false => {
  if (!silent) {
    showToast({ tone: 'danger', title: t(titleKey), message: t('errors.linkFailedBody') });
  }
  return false;
};

/** Resolves `true` only when the OS actually handed the URL to another app. */
export const safeOpenURL = async (
  url: string | null | undefined,
  { allowedHosts, silentOnFailure }: SafeOpenOptions = {},
): Promise<boolean> => {
  if (!url || !url.trim()) {
    return fail(silentOnFailure, 'errors.linkUnavailableTitle');
  }
  if (!isSchemeAllowed(url)) {
    return fail(silentOnFailure, 'errors.linkBlockedTitle');
  }
  const scheme = getScheme(url);
  const isWeb = scheme === 'http:' || scheme === 'https:';
  if (isWeb && allowedHosts?.length && !isHostAllowed(url, allowedHosts)) {
    return fail(silentOnFailure, 'errors.linkBlockedTitle');
  }
  try {
    // `canOpenURL` is false on iOS for schemes missing from
    // LSApplicationQueriesSchemes, so it is advisory for http(s) and
    // authoritative for the rest.
    if (!isWeb && !(await Linking.canOpenURL(url))) {
      return fail(silentOnFailure, 'errors.linkUnsupportedTitle');
    }
    await Linking.openURL(url);
    return true;
  } catch {
    return fail(silentOnFailure, 'errors.linkFailedTitle');
  }
};

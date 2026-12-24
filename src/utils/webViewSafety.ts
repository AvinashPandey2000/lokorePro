// WebView hardening.
// A <WebView> is a full browser embedded in the app, running with the app's
// network identity. Left at its defaults it will follow ANY navigation the
// loaded page requests — including a redirect to an attacker-controlled origin,
// a `javascript:` URL, or an `intent://` that launches an arbitrary Android
// component.
//
// Every <WebView> in this app must therefore set, at minimum:
//
//     <WebView
//       source={{ uri }}
//       originWhitelist={ORIGIN_WHITELIST}
//       onShouldStartLoadWithRequest={allowOnlyHosts(['loktore.com'])}
//       setSupportMultipleWindows={false}
//       javaScriptCanOpenWindowsAutomatically={false}
//       // Only turn these on if the embedded page genuinely needs them:
//       allowFileAccess={false}
//       allowUniversalAccessFromFileURLs={false}
//     />
//
// The guards below are the reusable half of that.

import { getHost, getScheme, isHostInList } from './url';

/** Schemes a navigation request may use. Everything else is refused. */
const ALLOWED_SCHEMES = ['https:', 'about:'] as const;

/** Pass to `originWhitelist` — blocks `file://`, `content://`, `intent://`. */
export const ORIGIN_WHITELIST = ['https://*'] as const;

/** The shape react-native-webview passes to `onShouldStartLoadWithRequest`. */
export type WebViewNavigation = {
  url: string;
  /** False for iframes and sub-resources; only top-level nav is worth gating. */
  isTopFrame?: boolean;
};

const isSchemeAllowed = (url: string): boolean => {
  const scheme = getScheme(url);
  return (
    scheme !== null && (ALLOWED_SCHEMES as readonly string[]).includes(scheme)
  );
};

/**
 * Builds an `onShouldStartLoadWithRequest` handler that only permits top-level
 * navigation to the given hosts (or their subdomains).
 *
 * @example onShouldStartLoadWithRequest={allowOnlyHosts(['loktore.com'])}
 */
export const allowOnlyHosts =
  (hosts: readonly string[]) =>
  (request: WebViewNavigation): boolean => {
    const { url, isTopFrame } = request;

    // Sub-frame loads (images, scripts, iframes) are already constrained by
    // `originWhitelist`; gating them here would break legitimate pages.
    if (isTopFrame === false) {
      return true;
    }

    if (!isSchemeAllowed(url) || /[\\\s]/.test(url)) {
      return false;
    }

    const host = getHost(url);
    if (!host) {
      // `about:blank` has no host and is how a WebView initialises.
      return url.trim().toLowerCase() === 'about:blank';
    }

    return isHostInList(host, hosts);
  };

// Legal documents are public Loktore pages. Check the initial source too:
// Android does not run the navigation callback for the first page.
const legalHost = allowOnlyHosts(['loktore.com']);

export const isLegalPage = (url: unknown): url is string =>
  typeof url === 'string' &&
  /^https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#]|$)/i.test(url) &&
  legalHost({ url });

export const allowLegalNavigation = ({ url }: WebViewNavigation): boolean =>
  url === 'about:blank' || isLegalPage(url);

/** Permits only `about:blank` — for WebViews rendered from an HTML string. */
export const isAboutBlankOnly = (request: WebViewNavigation): boolean =>
  request.url.trim().toLowerCase() === 'about:blank';

/**
 * Escapes a value before it is interpolated into an HTML string rendered by a
 * WebView. Skipping this on a backend-supplied field is stored XSS with the
 * app's own origin.
 */
export const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** The props every WebView in this app should spread. */
export const SAFE_WEBVIEW_PROPS = {
  originWhitelist: ORIGIN_WHITELIST,
  setSupportMultipleWindows: false,
  javaScriptCanOpenWindowsAutomatically: false,
  allowFileAccess: false,
  allowFileAccessFromFileURLs: false,
  allowUniversalAccessFromFileURLs: false,
  // A mixed-content page downgrades an https session to http silently.
  mixedContentMode: 'never' as const,
} as const;

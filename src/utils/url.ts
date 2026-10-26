// URL parsing shared by `safeOpenURL` and `webViewSafety`. RN's URL polyfill
// does not expose `protocol`/`hostname` reliably across platforms, so parse
// with explicit regexes instead of `new URL()`.

/** Lower-cased scheme including the colon (`https:`), or null. */
export const getScheme = (urlString: string): string | null => {
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(urlString.trim());
  return match?.[1] ? `${match[1].toLowerCase()}:` : null;
};

/** Lower-cased host without userinfo or port, or null. */
export const getHost = (urlString: string): string | null => {
  const match = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^/?#]+)/.exec(urlString.trim());
  if (!match?.[1]) {
    return null;
  }
  // Dropping userinfo matters: `https://evil.com@bank.example` is served by evil.com.
  const authority = match[1].split('@').pop() ?? '';
  return (authority.split(':')[0] ?? '').toLowerCase();
};

/** True when `host` is one of `hosts` or a subdomain of one. */
export const isHostInList = (host: string, hosts: readonly string[]): boolean =>
  hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));

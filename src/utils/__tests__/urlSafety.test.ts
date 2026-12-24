import { Linking } from 'react-native';

import { clearToasts, subscribeToToasts } from '@/core/feedback/toast';
import type { Toast } from '@/core/feedback/toast';

import { safeOpenURL } from '../safeOpenURL';
import { getHost, getScheme } from '../url';
import { allowLegalNavigation, isLegalPage, allowOnlyHosts, escapeHtml, isAboutBlankOnly, SAFE_WEBVIEW_PROPS } from '../webViewSafety';

describe('url parsing', () => {
  it('extracts scheme and host, ignoring userinfo and port', () => {
    expect(getScheme('HTTPS://x.com')).toBe('https:');
    expect(getHost('https://evil.com@bank.example:443/path')).toBe('bank.example');
    expect(getHost('mailto:a@b.c')).toBeNull();
  });
});

describe('safeOpenURL', () => {
  let toasts: readonly Toast[] = [];
  let unsubscribe: () => void;
  beforeEach(() => {
    jest.clearAllMocks();
    clearToasts();
    unsubscribe = subscribeToToasts((queue) => {
      toasts = queue;
    });
    jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
  });
  afterEach(() => {
    unsubscribe();
    jest.restoreAllMocks();
  });

  it('opens allowed schemes', async () => {
    expect(await safeOpenURL('https://loktore.com')).toBe(true);
    expect(await safeOpenURL('tel:+22670123456')).toBe(true);
  });

  it('blocks dangerous schemes and shows a toast instead of throwing', async () => {
    expect(await safeOpenURL('javascript:alert(1)')).toBe(false);
    expect(await safeOpenURL('http://loktore.com')).toBe(false);
    expect(await safeOpenURL('intent://x')).toBe(false);
    expect(Linking.openURL).not.toHaveBeenCalled();
    expect(toasts.length).toBeGreaterThan(0);
  });

  it('pins hosts when asked, including subdomains', async () => {
    expect(await safeOpenURL('https://apps.apple.com/x', { allowedHosts: ['apple.com'] })).toBe(true);
    expect(await safeOpenURL('https://evil.com', { allowedHosts: ['apple.com'], silentOnFailure: true })).toBe(false);
  });

  it('fails soft when no app can handle the link', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    expect(await safeOpenURL('mailto:a@b.c', { silentOnFailure: true })).toBe(false);
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    expect(await safeOpenURL('https://loktore.com', { silentOnFailure: true })).toBe(false);
  });
});

describe('webViewSafety', () => {
  const guard = allowOnlyHosts(['loktore.com']);

  it('only permits top-level navigation to allowed hosts', () => {
    expect(guard({ url: 'https://app.loktore.com/x' })).toBe(true);
    expect(guard({ url: 'https://evil.com' })).toBe(false);
    expect(guard({ url: 'javascript:alert(1)' })).toBe(false);
    expect(guard({ url: 'about:blank' })).toBe(true);
    expect(guard({ url: 'https://cdn.other.com/x.js', isTopFrame: false })).toBe(true);
  });

  it('applies the legal page policy to the initial source and subsequent redirects', () => {
    expect(isLegalPage('https://loktore.com/terms')).toBe(true);
    expect(allowLegalNavigation({ url: 'https://www.loktore.com/privacy' })).toBe(true);
    expect(isLegalPage(['https://loktore.com'])).toBe(false);
    expect(isLegalPage('about:blank')).toBe(false);
    expect(allowLegalNavigation({ url: 'about:blank' })).toBe(true);
    for (const url of ['http://loktore.com', 'https://loktore.com.example.org',
      'https://user@loktore.com', 'https://loktore.com:8080', 'https://example.org\\@loktore.com']) {
      expect(isLegalPage(url)).toBe(false);
      expect(allowLegalNavigation({ url })).toBe(false);
    }
  });

  it('escapes HTML and hardens WebView defaults', () => {
    expect(escapeHtml('<b a="1">\'&')).toBe('&lt;b a=&quot;1&quot;&gt;&#39;&amp;');
    expect(isAboutBlankOnly({ url: 'https://x' })).toBe(false);
    expect(SAFE_WEBVIEW_PROPS.allowFileAccess).toBe(false);
    expect(SAFE_WEBVIEW_PROPS.mixedContentMode).toBe('never');
  });
});

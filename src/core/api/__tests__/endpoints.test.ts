import { ENDPOINTS } from '../endpoints';
import { getXsrfToken, isSafeMethod, setXsrfTokenReader } from '../csrf';

describe('endpoints', () => {
  it('keeps the gateway service prefix on every path', () => {
    // The gateway answers unrouted paths with 200 "connected to gateway", so a
    // missing prefix would look like success and carry no data.
    const paths = Object.values(ENDPOINTS).map((value) => (typeof value === 'function' ? value('x') : value));
    paths.forEach((path) => expect(path).toMatch(/^\/loktore-(identity|governance)\/api\/v[12]\//));
  });

  it('encodes path parameters', () => {
    expect(ENDPOINTS.assignedEmployee('a/b')).toBe('/loktore-identity/api/v2/user/a%2Fb/assigned-employee');
  });
});

describe('csrf', () => {
  it('only guards mutating methods', () => {
    expect(isSafeMethod('GET')).toBe(true);
    expect(isSafeMethod(undefined)).toBe(true);
    expect(isSafeMethod('post')).toBe(false);
  });

  it('is inert by default and never throws when the reader fails', async () => {
    expect(await getXsrfToken()).toBeNull();
    setXsrfTokenReader(async () => {
      throw new Error('cookie jar unavailable');
    });
    expect(await getXsrfToken()).toBeNull();
    setXsrfTokenReader(async () => 'xsrf');
    expect(await getXsrfToken()).toBe('xsrf');
    setXsrfTokenReader(async () => null);
  });
});

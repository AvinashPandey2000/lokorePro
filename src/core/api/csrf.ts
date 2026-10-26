// CSRF double-submit header — inert until the backend issues an `XSRF-TOKEN`
// cookie.
//
// The server would set a signed, non-HttpOnly `XSRF-TOKEN` cookie at login and
// require the same value echoed as `X-XSRF-TOKEN` on every mutating request. JS
// cannot read `Set-Cookie` from a native request, so the value has to come from
// the native cookie store. No cookie reader is installed today, so the reader
// defaults to "no token" and requests go out unchanged; plugging one in via
// `setXsrfTokenReader` enables the header without touching the client.
//
// A leaf module: it imports nothing from the app.

export const XSRF_HEADER_NAME = 'X-XSRF-TOKEN';

// CSRF only guards state-changing requests; the server exempts these.
const SAFE_METHODS = new Set(['get', 'head', 'options']);

export const isSafeMethod = (method?: string): boolean =>
  SAFE_METHODS.has((method ?? 'get').toLowerCase());

export type XsrfTokenReader = () => Promise<string | null>;

let readXsrfToken: XsrfTokenReader = async () => null;

export const setXsrfTokenReader = (reader: XsrfTokenReader): void => {
  readXsrfToken = reader;
};

/** Never throws — a cookie-read failure must not block the request itself. */
export const getXsrfToken = async (): Promise<string | null> => {
  try {
    return await readXsrfToken();
  } catch {
    return null;
  }
};

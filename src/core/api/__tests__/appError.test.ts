import { AppError, isAppError, kindForStatus, toAppError } from '../appError';

describe('toAppError', () => {
  it('passes an AppError through unchanged', () => {
    const error = new AppError({ kind: 'server', message: 'x' });
    expect(toAppError(error)).toBe(error);
  });

  it('distinguishes a timeout from being offline', () => {
    expect(toAppError({ code: 'ECONNABORTED' }).kind).toBe('timeout');
    expect(toAppError({ code: 'ERR_NETWORK' }).kind).toBe('network');
    expect(toAppError(undefined).kind).toBe('network');
  });

  it('treats cancellation as its own kind', () => {
    expect(toAppError({ code: 'ERR_CANCELED' }).kind).toBe('cancelled');
  });

  it("prefers the backend's message over the transport string", () => {
    const error = toAppError({
      message: 'Request failed with status code 422',
      response: { status: 422, data: { message: 'Email already taken', errorCode: 'EMAIL_TAKEN' } },
    });
    expect(error).toMatchObject({ kind: 'validation', status: 422, message: 'Email already taken', code: 'EMAIL_TAKEN' });
  });

  it('maps both Laravel-style and flat field errors', () => {
    const error = toAppError({
      response: { status: 422, data: { errors: { email: ['taken'], phone: 'invalid', empty: [] } } },
    });
    expect(error.fieldErrors).toEqual({ email: 'taken', phone: 'invalid' });
  });

  it('reads Retry-After for rate limiting', () => {
    const error = toAppError({ response: { status: 429, data: {}, headers: { 'retry-after': '3' } } });
    expect(error).toMatchObject({ kind: 'rateLimited', retryAfterMs: 3000 });
  });

  it('never throws on a malformed body', () => {
    expect(() => toAppError({ response: { status: 500, data: 'connected to gateway' } })).not.toThrow();
    expect(toAppError({ response: { status: 500, data: null } }).kind).toBe('server');
  });

  it('exposes predicates used by retry and sign-out logic', () => {
    expect(new AppError({ kind: 'unauthorized', message: '' }).isUnauthorized).toBe(true);
    expect(new AppError({ kind: 'forbidden', message: '' }).isUnauthorized).toBe(true);
    expect(new AppError({ kind: 'network', message: '' }).isRetryable).toBe(true);
    expect(new AppError({ kind: 'server', message: '' }).isRetryable).toBe(true);
    expect(new AppError({ kind: 'validation', message: '' }).isRetryable).toBe(false);
    expect(isAppError(new Error('x'))).toBe(false);
  });

  it.each([
    [400, 'validation'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'validation'],
    [429, 'rateLimited'],
    [503, 'server'],
    [418, 'unknown'],
    [undefined, 'unknown'],
  ])('maps status %s to %s', (status, kind) => {
    expect(kindForStatus(status)).toBe(kind);
  });
});

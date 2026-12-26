import { AxiosHeaders } from 'axios';
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { AppError } from '../appError';
import { apiClient, resetUnauthorizedLatch, unwrapEnvelope } from '../client';
import { configureApiSession } from '../session';

// Real bodies captured from the dev gateway, so a change to the envelope or the
// passphrase fails here rather than on a device.
const ENCRYPTED_401 =
  'U2FsdGVkX18bYeHAKxazZsQVPMqKHcPyc6FmKG9gV5xes4aJzEkiPU/NRWaGdDpfbDgfj6Pg0KgYfdYqvF+wQfJNxTpxReR1h8LyTLiETck3CjPdflz+yvfSipxhjJksdg4ZoMhS74wTCPb8lVT5Jg==';
const ENCRYPTED_200 =
  'U2FsdGVkX19H5FiOHLaggxUadF5o6+aM/tO1qsISFmBlp0LYKVEQo1LQpgVGcg10rtnCkviKu8vv/4Fg658y3rtCRfUZa6VaQfft08DYQfWQt6peZNukDZHifAeI42Os0HokxyEIYI9/E+Soy9cHGSlMqEX/fZ9tENEOfw1cZpKGLDxwbwtPu8xZV20Oc3Oq';

interface Handler<T> {
  fulfilled: (value: T) => T | Promise<T>;
  rejected: (error: AxiosError) => Promise<never>;
}

// Axios does not type its interceptor manager's handler list, but driving the
// registered handlers directly is cheaper and less brittle than a mock adapter.
const handlersOf = <T,>(manager: unknown): Handler<T> => {
  const { handlers } = manager as { handlers: Handler<T>[] };
  const [first] = handlers;
  if (!first) throw new Error('interceptor not registered');
  return first;
};

const responseHandler = handlersOf<AxiosResponse>(apiClient.interceptors.response);
const requestHandler = handlersOf<InternalAxiosRequestConfig>(apiClient.interceptors.request);

const response = (data: unknown, status = 200): AxiosResponse =>
  ({ data, status, statusText: '', headers: {}, config: {} }) as AxiosResponse;

const axiosError = (data: unknown, status: number): AxiosError =>
  ({ response: response(data, status), isAxiosError: true }) as AxiosError;

const requestConfig = (method: string, headers: Record<string, string> = {}): InternalAxiosRequestConfig =>
  ({ method, headers: new AxiosHeaders(headers) });

describe('api client response interceptor', () => {
  beforeEach(() => {
    resetUnauthorizedLatch();
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  });

  it('decrypts a successful body into the plain envelope', async () => {
    const result = await responseHandler.fulfilled(response(ENCRYPTED_200));
    expect(result.data).toEqual({
      status: true,
      body: null,
      message: 'If an account with that email exists, a reset link has been sent.',
      errorCode: null,
    });
  });

  it('rejects a 2xx that carries status:false as a validation AppError', async () => {
    await expect(
      responseHandler.fulfilled(response({ status: false, message: 'Account is locked', errorCode: 'ACCOUNT_LOCKED' })),
    ).rejects.toMatchObject({ kind: 'validation', message: 'Account is locked', code: 'ACCOUNT_LOCKED' });
  });

  it('decrypts an error body so the backend message survives', async () => {
    const rejection = responseHandler.rejected(axiosError(ENCRYPTED_401, 401));
    await expect(rejection).rejects.toBeInstanceOf(AppError);
    await expect(responseHandler.rejected(axiosError(ENCRYPTED_401, 401))).rejects.toMatchObject({
      kind: 'unauthorized',
      status: 401,
      message: 'Invalid credentials',
    });
  });

  it('signs out exactly once when several requests fail with the same expired token', async () => {
    const onUnauthorized = jest.fn();
    configureApiSession({ readSession: () => null, onUnauthorized });
    await Promise.allSettled([
      responseHandler.rejected(axiosError({}, 401)),
      responseHandler.rejected(axiosError({}, 403)),
      responseHandler.rejected(axiosError({}, 401)),
    ]);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('keeps the status when the body cannot be decoded', async () => {
    await expect(responseHandler.rejected(axiosError('connected to gateway', 500))).rejects.toMatchObject({ kind: 'server', status: 500 });
  });
});

describe('api client request interceptor', () => {
  it('attaches the bearer token and defaults to JSON', async () => {
    configureApiSession({ readSession: async () => ({ token: 'tok-123', accountId: null }), onUnauthorized: () => {} });
    const config = await requestHandler.fulfilled(requestConfig('get'));
    expect(config.headers.Authorization).toBe('Bearer tok-123');
    expect(config.headers['Content-Type']).toBe('application/json');
  });

  it('sends no Authorization header while signed out', async () => {
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
    const config = await requestHandler.fulfilled(requestConfig('get'));
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('drops a hand-written multipart header so axios adds the boundary', async () => {
    const config = await requestHandler.fulfilled(requestConfig('post', { 'Content-Type': 'multipart/form-data' }));
    expect(config.headers['Content-Type']).toBeUndefined();
  });
});

describe('unwrapEnvelope', () => {
  it('returns the envelope body, or the payload when there is no envelope', () => {
    expect(unwrapEnvelope({ status: true, body: { id: 1 } })).toEqual({ id: 1 });
    expect(unwrapEnvelope([1, 2])).toEqual([1, 2]);
  });
});

it('does not expire a session for a provider permission denial or MFA challenge', async () => {
  resetUnauthorizedLatch();
  const onUnauthorized = jest.fn();
  configureApiSession({ readSession: () => null, onUnauthorized });
  await expect(responseHandler.rejected(axiosError({ errorCode: 'MFA_REQUIRED' }, 403))).rejects.toMatchObject({ code: 'MFA_REQUIRED' });
  expect(onUnauthorized).not.toHaveBeenCalled();
});

describe('provider access after login', () => {
  const denied = (path = 'provider/me/centers') => {
    const error = axiosError({ errorCode: 'UNAUTHENTICATED' }, 401);
    error.config = requestConfig('get', { Authorization: 'Bearer test-session' });
    error.config.url = '/loktore-centerprovider/api/v1/' + path;
    return responseHandler.rejected(error);
  };
  const signOut = jest.fn();
  beforeEach(() => {
    resetUnauthorizedLatch();
    signOut.mockClear();
    configureApiSession({ readSession: () => ({ token: 'test-session', accountId: null }), onUnauthorized: signOut });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  });

  it('keeps a verified session and shares one identity check across parallel denials', async () => {
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue(response({ body: { id: 'provider' } }));
    await Promise.all([denied(), denied('providers/invitations'), denied('sites')].map(result =>
      expect(result).rejects.toMatchObject({ kind: 'providerAccess' }),
    ));
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/loktore-identity/api/v1/accounts/me', expect.anything());
    expect(signOut).not.toHaveBeenCalled();
  });

  it('expires the session if Identity rejects it too', async () => {
    jest.spyOn(apiClient, 'get').mockImplementation(() => responseHandler.rejected(axiosError({}, 401)));
    await expect(denied()).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('ignores stale failures and never signs out a newer account', async () => {
    configureApiSession({ readSession: () => ({ token: 'next-session', accountId: null }), onUnauthorized: signOut });
    await expect(denied()).rejects.toMatchObject({ kind: 'cancelled' });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('keeps access blocked when the identity response is invalid', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValue(response('unrouted'));
    await expect(denied()).rejects.toMatchObject({ kind: 'unknown' });
    expect(signOut).not.toHaveBeenCalled();
  });
});

it('sends the exact login JSON without native cookies or a previous bearer token', async () => {
  const readSession = jest.fn(() => ({ token: 'previous-session', accountId: null }));
  configureApiSession({ readSession, onUnauthorized: jest.fn() });
  const credentials = { email: 'test+provider_1@example.test', password: 'Demo@1234567' };
  try {
    await apiClient.post('/loktore-identity/api/v1/auth/login', credentials, {
      headers: { authorization: 'Bearer previous-session', Cookie: 'old=test' },
      adapter: async config => {
        expect(config.withCredentials).toBe(false);
        expect(config.headers.has('Authorization')).toBe(false);
        expect(config.headers.has('Cookie')).toBe(false);
        expect(config.headers.getContentType()).toBe('application/json');
        expect(config.data).toBe(JSON.stringify(credentials));
        return response({ status: true });
      },
    });
    expect(readSession).not.toHaveBeenCalled();
  } finally {
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  }
});

it('preserves a login 401 reason without expiring the session', async () => {
  const signOut = jest.fn();
  configureApiSession({ readSession: () => null, onUnauthorized: signOut });
  const error = axiosError(ENCRYPTED_401, 401);
  error.config = requestConfig('post');
  error.config.url = '/loktore-identity/api/v1/auth/login';
  resetUnauthorizedLatch();
  await expect(responseHandler.rejected(error)).rejects.toMatchObject({ kind: 'unauthorized', code: 'INVALID_CREDENTIALS' });
  expect(signOut).not.toHaveBeenCalled();
});

it('preserves upstream error codes on double-wrapped HTTP failures', async () => {
  const error = axiosError({
    status: true,
    body: { status: false, message: 'Verification required', errorCode: 'MFA_REQUIRED' },
    message: 'Decrypted successfully',
  }, 403);
  await expect(responseHandler.rejected(error)).rejects.toMatchObject({ code: 'MFA_REQUIRED', status: 403 });
});

it('keeps a gateway rejection authoritative and leaves domain status fields alone', async () => {
  const data = { status: 'ACTIVE', body: 'sample', message: 'Example' };
  const result = await responseHandler.fulfilled(response({ status: true, body: data }));
  expect(unwrapEnvelope(result.data)).toEqual(data);
  await expect(responseHandler.fulfilled(response({
    status: false, errorCode: 'DENIED', body: { status: true, body: {} },
  }))).rejects.toMatchObject({ code: 'DENIED' });
});

describe('provider account header', () => {
  const accountId = '11111111-1111-4111-8111-111111111111';
  const providerRequest = (path = 'provider/me/centers') => {
    const config = requestConfig('get', { 'X-Account-Id': 'stale' });
    config.url = '/loktore-centerprovider/api/v1/' + path;
    return requestHandler.fulfilled(config);
  };
  afterEach(() => {
    jest.restoreAllMocks();
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  });

  it('replaces supplied IDs and scopes the header to signed-in singular provider calls', async () => {
    configureApiSession({ readSession: () => ({ token: 'first', accountId }), onUnauthorized: () => {} });
    expect((await providerRequest('provider/me')).headers.get('x-account-id')).toBe(accountId);
    expect((await providerRequest('providers/invitations')).headers.has('x-account-id')).toBe(false);
    const second = '22222222-2222-4222-8222-222222222222';
    configureApiSession({ readSession: () => ({ token: 'second', accountId: second }), onUnauthorized: () => {} });
    const headers = (await providerRequest()).headers;
    expect(headers.get('x-account-id')).toBe(second);
    expect(headers.Authorization).toBe('Bearer second');
    configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
    expect((await providerRequest()).headers.has('x-account-id')).toBe(false);
  });

  it('shares an identity lookup for token-only installs', async () => {
    configureApiSession({ readSession: () => ({ token: 'legacy', accountId: null }), onUnauthorized: () => {} });
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue(response({ body: { id: accountId } }));
    const calls = await Promise.all([providerRequest(), providerRequest('provider/me')]);
    expect(get).toHaveBeenCalledTimes(1);
    for (const call of calls) expect(call.headers.get('x-account-id')).toBe(accountId);
  });

  it('blocks invalid IDs and a token change during lookup', async () => {
    configureApiSession({ readSession: () => ({ token: 'test', accountId: 'bad' }), onUnauthorized: () => {} });
    await expect(providerRequest()).rejects.toMatchObject({ kind: 'providerAccess' });
    let token = 'legacy';
    configureApiSession({ readSession: () => ({ token, accountId: null }), onUnauthorized: () => {} });
    jest.spyOn(apiClient, 'get').mockImplementation(async () => {
      token = 'changed';
      return response({ body: { id: accountId } });
    });
    await expect(providerRequest()).rejects.toMatchObject({ kind: 'cancelled' });
  });
});

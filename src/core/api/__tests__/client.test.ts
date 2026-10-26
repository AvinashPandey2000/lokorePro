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
  ({ method, headers: { ...headers } }) as unknown as InternalAxiosRequestConfig;

describe('api client response interceptor', () => {
  beforeEach(() => {
    resetUnauthorizedLatch();
    configureApiSession({ readToken: () => null, onUnauthorized: () => {} });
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
    configureApiSession({ readToken: () => null, onUnauthorized });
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
    configureApiSession({ readToken: async () => 'tok-123', onUnauthorized: () => {} });
    const config = await requestHandler.fulfilled(requestConfig('get'));
    expect(config.headers.Authorization).toBe('Bearer tok-123');
    expect(config.headers['Content-Type']).toBe('application/json');
  });

  it('sends no Authorization header while signed out', async () => {
    configureApiSession({ readToken: () => null, onUnauthorized: () => {} });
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

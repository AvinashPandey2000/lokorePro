import { extractSession, isOtpIntent } from '../model';

jest.mock('@/core/api/client', () => ({
  postJson: jest.fn(async () => ({
    accessToken: 'live-token',
    account: { id: 'u1', roles: ['HEALTHCARE_PROFESSIONAL'] },
  })),
  getJson: jest.fn(),
}));

const loadService = (mode: 'mock' | 'live') => {
  process.env.EXPO_PUBLIC_AUTH_MODE = mode;
  let service: typeof import('../api/authService') | undefined;
  jest.isolateModules(() => {
    service = require('../api/authService');
  });
  if (!service) throw new Error('service did not load');
  return service;
};

describe('auth model', () => {
  it('extracts the token from current and legacy response shapes', () => {
    expect(extractSession({ accessToken: 'a', userId: 'u' })).toEqual({ token: 'a', userId: 'u' });
    expect(extractSession({ token: 'b', _id: 'x' })).toEqual({ token: 'b', userId: 'x' });
    expect(extractSession(null)).toEqual({ token: null, userId: null });
  });

  it('only accepts known OTP intents from route params', () => {
    expect(isOtpIntent('forgot')).toBe(true);
    expect(isOtpIntent('admin')).toBe(false);
    expect(isOtpIntent(undefined)).toBe(false);
  });
});

describe('auth service', () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_AUTH_MODE = 'mock';
  });

  it('keeps the UI-only flow in mock mode: no network, no token', async () => {
    const service = loadService('mock');
    const { postJson } = jest.requireMock<typeof import('@/core/api/client')>('@/core/api/client');
    jest.mocked(postJson).mockClear();
    expect(await service.login({ identifier: 'a@b.c', password: 'abcd1234', persist: true })).toEqual({
      token: null,
      userId: null,
    });
    expect(await service.verifyOtp('123456')).toEqual({ token: null, userId: null });
    await service.registerPushToken('device');
    expect(postJson).not.toHaveBeenCalled();
  });

  it('calls the identity endpoints in live mode, sending email and rejecting unsupported phone login', async () => {
    const service = loadService('live');
    const { postJson } = jest.requireMock<typeof import('@/core/api/client')>('@/core/api/client');
    jest.mocked(postJson).mockClear();
    expect(await service.login({ identifier: 'a@b.c', password: 'abcd1234', persist: true })).toEqual({
      token: 'live-token',
      userId: 'u1',
    });
    expect(postJson).toHaveBeenLastCalledWith('/loktore-identity/api/v1/auth/login', {
      email: 'a@b.c',
      password: 'abcd1234',
    });
    await expect(
      service.login({ identifier: '+22670123456', password: 'abcd1234', persist: false }),
    ).rejects.toMatchObject({ kind: 'unknown' });
    expect(postJson).toHaveBeenCalledTimes(1);
    await service.registerPushToken('device');
    expect(postJson).toHaveBeenLastCalledWith('/loktore-identity/api/v2/user/fcm-token', {
      fcmToken: 'device',
    });
  });
});

import { apiClient, getJson } from '@/core/api/client';
import { ENDPOINTS, providerEndpoints } from '@/core/api/endpoints';
import { configureApiSession } from '@/core/api/session';
import { env } from '@/core/config/env';

import { resetSecureStorageCache, clearStoredApiToken } from '@/core/storage/secureStorage';
import { createTestContext } from '@/test-utils/providers';
import { signIn, wireApiSession } from '@/features/session/sessionService';
import { login } from '../api/authService';

const session = {
  accessToken: 'sample-access',
  refreshToken: 'sample-refresh',
  account: { id: '11111111-1111-4111-8111-111111111111', roles: ['HEALTHCARE_PROFESSIONAL'] },
  mfa: { evidence: 'none', state: 'NOT_REQUIRED' },
};
const success = (body: unknown) => ({ status: true, body, message: 'Login successful', errorCode: null });
const gateway = (body: unknown) => ({ ...success(body), message: 'Decrypted successfully' });
const adapter = apiClient.defaults.adapter;
const credentials = { identifier: 'sample@example.test', password: 'sample', persist: true };

beforeEach(() => {
  jest.replaceProperty(env, 'authMode', 'live');
});
afterEach(async () => {
  await clearStoredApiToken();
  apiClient.defaults.adapter = adapter;
  configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
  jest.restoreAllMocks();
});

it.each([session, success(session), gateway(success(session))])(
  'pairs the login account ID and access token on a cold provider request %#',
  async payload => {
    apiClient.defaults.adapter = async config => {
      const signingIn = config.url === ENDPOINTS.LOGIN;
      if (signingIn) {
        expect(config.headers.has('x-account-id')).toBe(false);
      } else {
        expect(config.headers.get('x-account-id')).toBe(session.account.id);
        expect(config.url).toBe(providerEndpoints.centers);
        expect(config.headers.Authorization).toBe('Bearer sample-access');
      }
      return {
        config, status: 200, statusText: 'OK', headers: {},
        data: signingIn ? payload : gateway(success([{ centerId: 'sample-centre' }])),
      };
    };
    const result = await login(credentials);
    expect(result).toEqual({
      userId: session.account.id,
      token: session.accessToken,
      refreshToken: session.refreshToken,
    });
    const { store, queryClient } = createTestContext();
    const deps = { dispatch: store.dispatch, queryClient };
    wireApiSession(deps);
    await signIn(deps, result);
    resetSecureStorageCache();
    await expect(getJson(providerEndpoints.centers)).resolves.toEqual([{ centerId: 'sample-centre' }]);
  },
);

it('rejects an upstream MFA challenge even when gateway decryption succeeds', async () => {
  apiClient.defaults.adapter = async config => ({
    config, status: 200, statusText: 'OK', headers: {},
    data: gateway({ status: false, body: null, errorCode: 'MFA_REQUIRED', message: 'Verification required' }),
  });
  await expect(login(credentials)).rejects.toMatchObject({ kind: 'validation', code: 'MFA_REQUIRED' });
});

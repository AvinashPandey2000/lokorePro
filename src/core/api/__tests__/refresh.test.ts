import { getJson, postJson, resetUnauthorizedLatch } from '../client';
import { ENDPOINTS, providerEndpoints } from '../endpoints';
import { configureApiSession } from '../session';
import type { ApiSession } from '../session';
import { installContractGateway } from '@/test-utils/contractGateway';
import type { GatewayReply } from '@/test-utils/contractGateway';

const accountId = '11111111-1111-4111-8111-111111111111';
const signOut = jest.fn();
let session: ApiSession | null;
let valid: string;
let refreshReply: GatewayReply;
let gateway: ReturnType<typeof installContractGateway>;
const refreshes = () => gateway.requests.filter(request => request.route === 'POST /auth/refresh');

beforeEach(() => {
  resetUnauthorizedLatch();
  signOut.mockClear();
  session = { token: 'old', accountId, refreshToken: 'refresh-1' };
  valid = 'new';
  refreshReply = { body: { accessToken: 'new', refreshToken: 'refresh-2' } };
  gateway = installContractGateway(({ route, token }) => {
    if (route === 'POST /auth/refresh') return refreshReply;
    return token === valid ? { body: { id: accountId } } : { status: 401 };
  });
  configureApiSession({
    readSession: () => session,
    onUnauthorized: signOut,
    replaceTokens: async (previous, next) => {
      if (session?.token !== previous) return false;
      session = { ...next, accountId };
      return true;
    },
  });
});
afterEach(() => {
  expect(gateway.violations).toEqual([]);
  gateway.restore();
  configureApiSession({ readSession: () => null, onUnauthorized: () => {} });
});

it('shares one refresh between parallel requests and replays each once', async () => {
  await Promise.all([getJson(ENDPOINTS.MY_PROFILE), getJson(providerEndpoints.me), getJson(providerEndpoints.centers)]);
  expect(refreshes()).toHaveLength(1);
  expect(refreshes()[0]).toMatchObject({ body: { refreshToken: 'refresh-1' }, token: null });
  expect(session).toEqual({ token: 'new', refreshToken: 'refresh-2', accountId });
  expect(signOut).not.toHaveBeenCalled();
});

it('ends the session once when the refresh token is rejected', async () => {
  refreshReply = { status: 401, errorCode: 'INVALID_REFRESH_TOKEN' };
  await Promise.allSettled([getJson(ENDPOINTS.MY_PROFILE), getJson(providerEndpoints.me)]);
  expect(signOut).toHaveBeenCalledTimes(1);
});

it.each([{ status: 503 }, { body: {} }])('keeps the session through an outage or invalid reply %#', async reply => {
  refreshReply = reply;
  await expect(getJson(ENDPOINTS.MY_PROFILE)).rejects.toMatchObject({ name: 'AppError' });
  expect(signOut).not.toHaveBeenCalled();
  expect(session?.token).toBe('old');
});

it('does not loop when the refreshed token is refused as well', async () => {
  valid = 'neither';
  await expect(getJson(ENDPOINTS.MY_PROFILE)).rejects.toMatchObject({ kind: 'unauthorized' });
  expect(refreshes()).toHaveLength(1);
  expect(signOut).toHaveBeenCalledTimes(1);
});

it('drops the refreshed tokens if the user signed out meanwhile', async () => {
  configureApiSession({ readSession: () => session, onUnauthorized: signOut, replaceTokens: async () => false });
  await expect(getJson(ENDPOINTS.MY_PROFILE)).rejects.toMatchObject({ kind: 'cancelled' });
  expect(signOut).not.toHaveBeenCalled();
});

it('revokes the session it is given, not the current one', async () => {
  await postJson(ENDPOINTS.LOGOUT, { refreshToken: 'x' }, { headers: { Authorization: 'Bearer new' } });
  expect(gateway.requests[0]).toMatchObject({ token: 'new' });
});

it('reports a centre permission denial without calling the session expired', async () => {
  gateway.restore();
  gateway = installContractGateway(() => ({ status: 403, errorCode: 'FORBIDDEN' }));
  await expect(getJson(providerEndpoints.centers)).rejects.toMatchObject({ kind: 'providerAccess', code: 'FORBIDDEN' });
});

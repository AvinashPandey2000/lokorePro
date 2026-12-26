import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';
import Invitations from '@/app/(app)/(stack)/invitations';
import { getJson, postJson, patchJson } from '@/core/api/client';
import { AppError } from '@/core/api/appError';
import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { createTestContext, makeWrapper } from '@/test-utils/providers';
import { entry, entries, change, lookup, getSites, currentAccount } from '../api/management';

jest.mock('@/core/api/client', () => ({ getJson: jest.fn(), postJson: jest.fn(), patchJson: jest.fn() }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/components/shell/AppShellScreen', () => ({
  AppShellScreen: ({ children }: { children: React.ReactNode }) => children,
}));
const id = '11111111-1111-4111-8111-111111111111';
const accountId = '22222222-2222-4222-8222-222222222222';
const centerId = '33333333-3333-4333-8333-333333333333';
const site = '44444444-4444-4444-8444-444444444444';
const email = 'sample@example.test';
const doctor = { id: accountId, email, admin: false };
const admin = { ...doctor, admin: true };
const invitation = {
  id,
  centerId,
  providerEmail: email,
  status: 'PENDING',
  direction: 'CENTER_TO_PROVIDER',
  token: 'discard',
  history: [{ action: 'Created' }],
};
const association = {
  id,
  centerId,
  providerId: accountId,
  provider: { id: accountId, firstName: 'Test', lastName: 'Provider' },
  status: 'ACTIVE',
  calendarDelegation: 'NONE',
  publicVisibility: false,
};
const signal = new AbortController().signal;
const base = '/loktore-centerprovider/api/v1/providers/';
const get = jest.mocked(getJson);
beforeAll(async () => {
  await changeLanguage('en');
});
beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(env, 'authMode', 'live');
});
afterEach(() => jest.restoreAllMocks());
async function mount(isAdmin = false, width = 390) {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height: 740, scale: 2, fontScale: 1.2 });
  get.mockImplementation(async url => {
    if (url.endsWith('accounts/me'))
      return {
        id: accountId,
        email,
        roles: isAdmin ? ['CENTER_ADMIN', 'HEALTHCARE_PROFESSIONAL'] : ['HEALTHCARE_PROFESSIONAL'],
      };
    if (url.endsWith('/lookup')) return { found: false };
    if (url.endsWith('/sites')) return { centerId, items: [{ centerId, id: site, name: 'North' }] };
    const item = url.includes('/associations') ? association : invitation;
    return url.endsWith(id) ? item : { items: [item], total: 1 };
  });
  await render(<Invitations />, {
    wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light'),
  });
  await screen.findByText('View details');
}
const press = async (title: string) => fireEvent.press(await screen.findByText(title));
it.each([320, 430, 1024])('reviews a personal invitation at width %i without admin actions', async width => {
  await mount(false, width);
  expect(screen.queryByText('Invite provider')).toBeNull();
  await press('View details');
  expect(await screen.findByText('Created')).toBeTruthy();
  expect(screen.queryByText('Send reminder')).toBeNull();
  await press('Decline');
  await press('Back');
  await press('Accept');
  expect(patchJson).not.toHaveBeenCalled();
  await press('Confirm');
  await waitFor(() =>
    expect(patchJson).toHaveBeenCalledWith(base + 'invitations/' + id + '/accept', { accountId }),
  );
  await screen.findByText('View details');
});
it('checks the recipient before creating a new centre invitation', async () => {
  await mount(true);
  await press('Invite provider');
  await fireEvent.changeText(screen.getByLabelText('Email or phone'), 'new@example.test');
  await press('Look up provider');
  expect(await screen.findByText('No account found.')).toBeTruthy();
  await press('Send invitation');
  expect(postJson).not.toHaveBeenCalled();
  await press('Confirm');
  await waitFor(() =>
    expect(postJson).toHaveBeenCalledWith(base + 'invitations', {
      accountId,
      providerEmail: 'new@example.test',
      direction: 'CENTER_TO_PROVIDER',
      invitationType: 'NEW',
    }),
  );
});
it('assigns a site after explicit replacement review', async () => {
  await mount(true);
  await press('Associations');
  await screen.findByText('Test Provider');
  await press('View details');
  await press('Edit sites');
  await press('North');
  await press('Replace sites');
  expect(await screen.findByText('Replace sites · North')).toBeTruthy();
  await press('Confirm');
  await waitFor(() =>
    expect(patchJson).toHaveBeenCalledWith(base + 'associations/' + id + '/sites', {
      accountId,
      siteIds: [site],
    }),
  );
});
it('limits saved responses to the requested user and excludes invitation secrets', async () => {
  get
    .mockResolvedValueOnce(invitation)
    .mockResolvedValueOnce({ ...invitation, providerEmail: 'another@example.test' })
    .mockResolvedValueOnce({ ...invitation, id: site })
    .mockResolvedValueOnce({ centerId: site, items: [] })
    .mockResolvedValueOnce({});
  expect(await entry(doctor, 'invitations', id, signal)).not.toHaveProperty('token');
  await expect(entry(doctor, 'invitations', id, signal)).rejects.toThrow();
  await expect(entry(doctor, 'invitations', id, signal)).rejects.toThrow();
  await expect(getSites(admin, centerId, signal)).rejects.toThrow();
  await expect(currentAccount(signal)).rejects.toThrow();
  await expect(entries(doctor, 'associations', 1, signal)).rejects.toThrow();
  await expect(change(doctor, { action: 'status', id, status: 'REMOVED' })).rejects.toThrow();
  await expect(lookup(doctor, email)).rejects.toThrow();
  await expect(change(admin, { action: 'sites', id, siteIds: ['bad'] })).rejects.toThrow();
  expect(patchJson).not.toHaveBeenCalled();
});
it('maps phone lookup, existing provider, invitation actions and association patches', async () => {
  get.mockResolvedValueOnce({ found: true, provider: { email, firstName: 'Test' } });
  const phone = '+12025550123';
  expect(await lookup(admin, phone)).toEqual({ email, name: 'Test' });
  expect(get).toHaveBeenCalledWith(base + 'lookup', { accountId, phone });
  await change(admin, { action: 'invite', existing: true, email, phone });
  expect(postJson).toHaveBeenCalledWith(base + 'invitations', {
    providerEmail: email,
    providerPhone: phone,
    accountId,
    direction: 'CENTER_TO_PROVIDER',
    invitationType: 'EXISTING',
  });
  for (const action of ['decline', 'remind', 'cancel'] as const) {
    await change(admin, { action, id });
    expect(patchJson).toHaveBeenCalledWith(base + 'invitations/' + id + '/' + action, { accountId });
  }
  await change(admin, { action: 'visibility', id, visible: true, delegated: true });
  expect(patchJson).toHaveBeenCalledWith(base + 'associations/' + id + '/visibility', {
    accountId,
    publicVisibility: true,
    calendarDelegation: 'FRONT_DESK',
  });
  await change(admin, { action: 'status', id, status: 'SUSPENDED' });
  expect(patchJson).toHaveBeenCalledWith(base + 'associations/' + id + '/status', {
    accountId,
    status: 'SUSPENDED',
  });
});

it('keeps the reviewed email after a conflict without replaying the invitation', async () => {
  await mount(true);
  jest
    .mocked(postJson)
    .mockRejectedValueOnce(new AppError({ kind: 'validation', message: 'Duplicate', status: 409 }));
  await press('Invite provider');
  await fireEvent.changeText(screen.getByLabelText('Email or phone'), 'new@example.test');
  await press('Look up provider');
  await press('Send invitation');
  await press('Confirm');
  expect(await screen.findByText('An invitation or association already exists.')).toBeTruthy();
  await press('Back');
  expect(screen.getByLabelText('Email or phone').props.value).toBe('new@example.test');
  expect(postJson).toHaveBeenCalledTimes(1);
});

it('opens permissions and the schedule of a team member', async () => {
  await mount(true);
  await press('Associations');
  await press('View details');
  await press('Manage permissions');
  await waitFor(() => expect(get).toHaveBeenCalledWith(base + 'associations/' + id + '/rights', undefined, expect.anything()));
  await press('Hours, absences and services');
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(base + 'associations/' + id + '/availability', { accountId }, expect.anything()),
  );
});
it('treats a missing centre as no invitations for a doctor, but not for an administrator', async () => {
  get.mockRejectedValue(new AppError({ kind: 'notFound', status: 404, message: 'Example' }));
  expect(await entries(doctor, 'invitations', 1, signal)).toEqual({ total: 0, items: [] });
  await expect(entries(admin, 'invitations', 1, signal)).rejects.toMatchObject({ status: 404 });
});

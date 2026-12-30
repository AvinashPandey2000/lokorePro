import * as Haptics from 'expo-haptics';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';

import SettingsScreen from '@/app/(app)/(stack)/settings';
import { env } from '@/core/config/env';
import { useProviderIdentity } from '../hooks';
import { AppError } from '@/core/api/appError';
import { getJson, patchJson, postJson } from '@/core/api/client';
import { changeLanguage } from '@/core/i18n';
import { signedOut } from '@/core/store/sessionSlice';
import { ProviderAgenda, ProviderDetail } from '@/features/appointments/components/ProviderAgenda';
import {
  readPrescription,
  writePrescription,
  validPrescription,
} from '@/features/prescriptions/api/visitPrescription';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { getPortalProfile, getRights, updateRights } from '../api/portal';
import { DrawerCenter } from '../components/CenterSwitcher';
import { PortalSettings } from '../components/PortalSettings';
import { PortalCenters, PortalProfile } from '../components/Portal';

jest.mock('@/core/api/client', () => ({ getJson: jest.fn(), postJson: jest.fn(), patchJson: jest.fn() }));
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: jest.fn() }));
jest.mock('expo-router', () => ({
  useNavigation: () => ({ dispatch: jest.fn() }),
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({
    id: '33333333-3333-4333-8333-333333333333',
    centerId: '11111111-1111-4111-8111-111111111111',
  }),
}));
jest.mock('@/components/shell/AppShellScreen', () => {
  const { Button } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    AppShellScreen: ({
      children, chrome, footer, floatingAction, onBack,
    }: import('@/components/shell/AppShellScreen').AppShellScreenProps) => (
      <>
        {onBack ? <Button title="Header back" onPress={onBack} /> : null}
        {chrome}
        {children}
        {footer}
        {floatingAction}
      </>
    ),
  };
});

const centerId = '11111111-1111-4111-8111-111111111111';
const associationId = '22222222-2222-4222-8222-222222222222';
const id = '33333333-3333-4333-8333-333333333333';
const secondId = '44444444-4444-4444-8444-444444444444';
const secondAssociation = '55555555-5555-4555-8555-555555555555';
const center = {
  centerId,
  associationId,
  centerName: 'First centre',
  pendingApprovalToday: 1,
  totalToday: 2,
};
const second = {
  ...center,
  centerId: secondId,
  associationId: secondAssociation,
  centerName: 'Second centre',
};
const profile = {
  provider: {
    id,
    firstName: 'Test',
    lastName: 'Practitioner',
    email: 'provider@example.test',
    status: 'ACTIVE',
  },
  associations: [
    {
      id: associationId,
      providerId: id,
      centerId,
      status: 'ACTIVE',
      publicVisibility: true,
      calendarDelegation: 'NONE',
    },
  ],
};
const rights = { associationId, canPrescribe: true, canBookAppointments: true, autoApproveBookings: false };
const visit = {
  id,
  centerId,
  patientId: secondId,
  patientName: 'Test Patient',
  status: 'completed',
  consultationMode: 'f2f',
  durationMinutes: 30,
  startTime: '09:00',
  appointmentDate: '2026-03-10',
  paymentTiming: 'post',
};
const history = [{ id, event: 'Confirmed by provider', createdAt: '2026-03-10T09:00:00Z' }];
const target = { appointmentId: id, centerId };
const drug = { name: 'Test item', dosage: '', duration: '', instructions: '', frequency: '' };
const draft = { diagnosis: '', medications: [drug], notes: '' };
const rx = { ...target, ...draft, id: secondId, updatedAt: '2026-03-10T10:00:00Z' };
const signal = new AbortController().signal;
const get = jest.mocked(getJson);
const patch = jest.mocked(patchJson);
const post = jest.mocked(postJson);
const prefix = '/loktore-centerprovider/api/v1/provider';
beforeAll(async () => {
  await changeLanguage('en');
});
beforeEach(() => {
  jest.clearAllMocks();
  get.mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [center, second];
    if (url.endsWith('/me')) return profile;
    if (url.endsWith('/settings'))
      return {
        rights: {
          ...rights,
          associationId: url.includes(secondAssociation) ? secondAssociation : associationId,
        },
      };
    if (url.endsWith('/appointments')) return { items: [visit], total: 1 };
    if (url.endsWith('/prescription')) return rx;
    return { appointment: visit, history };
  });
});
afterEach(() => jest.restoreAllMocks());

it('rejects malformed responses, unrelated rights and empty patches', async () => {
  get
    .mockResolvedValueOnce({
      ...profile,
      associations: [{ ...profile.associations[0], providerId: secondId }],
    })
    .mockResolvedValueOnce({ rights });
  await expect(getPortalProfile(signal)).rejects.toThrow();
  await expect(getRights(secondAssociation, signal)).rejects.toThrow();
  await expect(updateRights(associationId, {})).rejects.toThrow();
  expect(patch).not.toHaveBeenCalled();
});
it.each([320, 430, 1024])(
  'loads profile, switches active centre and saves only changed settings at width %i',
  async width => {
    jest
      .spyOn(RN, 'useWindowDimensions')
      .mockReturnValue({ width, height: width === 1024 ? 768 : 850, fontScale: 1.2, scale: 2 });
    const context = createTestContext();
    const page = await render(<PortalProfile />, {
      wrapper: makeWrapper(context, width === 1024 ? 'dark' : 'light'),
    });
    expect(await screen.findByText('Test Practitioner')).toBeTruthy();
    await page.rerender(<PortalCenters />);
    expect(await screen.findByText('Public visibility')).toBeTruthy();
    await fireEvent.press(await screen.findByLabelText('Active center, First centre'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Second centre' }));
    expect(context.store.getState().session.selectedCenterId).toBe(secondId);
    await page.rerender(<PortalSettings />);
    patch.mockResolvedValueOnce({
      rights: { ...rights, associationId: secondAssociation, autoApproveBookings: true },
    });
    await fireEvent.press(await screen.findByText('Automatically confirm bookings'));
    await fireEvent.press(screen.getByText('Save changes'));
    expect(await screen.findByText('Settings saved')).toBeTruthy();
    expect(patch).toHaveBeenCalledWith(prefix + '/associations/' + secondAssociation + '/settings', {
      autoApproveBookings: true,
    });
    await page.rerender(<ProviderAgenda />);
    expect(await screen.findByText('Book an appointment')).toBeTruthy();
    expect(get).toHaveBeenCalledWith(
      prefix + '/centers/' + secondId + '/appointments',
      expect.anything(),
      expect.anything(),
    );
    await page.unmount();
    context.store.dispatch(signedOut('user'));
    expect(context.store.getState().session.selectedCenterId).toBeNull();
  },
);
it('keeps prescriptions navigable without a booking action before and after selecting a centre', async () => {
  get.mockResolvedValueOnce([]);
  const router = jest.requireMock('expo-router').router;
  await render(<ProviderAgenda prescriptions />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('No active centers')).toBeOnTheScreen();
  expect(screen.queryByTestId('book-visit-fab')).toBeNull();
  await fireEvent.press(screen.getByText('Header back'));
  expect(router.back).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByText('Test Patient')).toBeOnTheScreen();
  expect(screen.queryByTestId('book-visit-fab')).toBeNull();
  await fireEvent.press(screen.getByText('Header back'));
  expect(router.back).toHaveBeenCalledTimes(2);
});

it('loads the completed visit list, prescription and history and patches changed fields after review', async () => {
  const page = await render(<ProviderAgenda prescriptions />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('Test Patient')).toBeTruthy();
  expect(get).toHaveBeenCalledWith(
    prefix + '/centers/' + centerId + '/appointments',
    expect.objectContaining({ status: 'completed' }),
    expect.anything(),
  );
  await page.rerender(<ProviderDetail />);
  expect(await screen.findByText('Confirmed by provider')).toBeTruthy();
  expect(await screen.findByText('1. Test item')).toBeTruthy();
  await fireEvent.press(await screen.findByText('Edit prescription'));
  await fireEvent.changeText(screen.getByLabelText('Notes'), 'Test note');
  await fireEvent.press(screen.getByText('Review prescription'));
  expect(patch).not.toHaveBeenCalled();
  patch.mockResolvedValueOnce({ ...rx, notes: 'Test note' });
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() =>
    expect(patch).toHaveBeenCalledWith(
      prefix + '/centers/' + centerId + '/appointments/' + id + '/prescription',
      { notes: 'Test note' },
    ),
  );
  expect(await screen.findByText('Prescription saved')).toBeTruthy();
});
it('creates only after 404, review and a named medication', async () => {
  const read = get.getMockImplementation();
  let created = false;
  get.mockImplementation(async (url, params, options) => {
    if (url.endsWith('/prescription') && !created)
      throw new AppError({ kind: 'notFound', status: 404, message: 'missing' });
    return read?.(url, params, options);
  });
  post.mockImplementation(async () => {
    created = true;
    return rx;
  });
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByText('Write prescription'));
  expect(screen.getByRole('button', { name: 'Review prescription' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Medication 1'), 'Test item');
  await fireEvent.press(screen.getByText('Add medication'));
  await fireEvent.press(screen.getAllByText('Remove medication')[1] ?? screen.getByText('Remove medication'));
  await fireEvent.press(screen.getByText('Review prescription'));
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText('Prescription saved')).toBeTruthy();
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith(
    prefix + '/centers/' + centerId + '/appointments/' + id + '/prescription',
    expect.objectContaining({ medications: [expect.objectContaining({ name: 'Test item' })] }),
  );
});
it('keeps permission failures distinct from missing prescriptions', async () => {
  get
    .mockRejectedValueOnce(new AppError({ kind: 'forbidden', status: 403, message: 'denied' }))
    .mockResolvedValueOnce({ ...rx, centerId: secondId });
  await expect(readPrescription(target, signal)).rejects.toMatchObject({ status: 403 });
  await expect(readPrescription(target, signal)).rejects.toThrow();
  expect(validPrescription({ ...draft, medications: [] })).toBe(false);
  expect(validPrescription({ ...draft, notes: 'x'.repeat(2001) })).toBe(false);
  await expect(
    writePrescription(target, { ...draft, medications: [{ ...drug, name: '  ' }] }, null),
  ).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
});
it('edits payment timing and notes on an active visit', async () => {
  const active = { ...visit, status: 'confirmed' };
  get.mockResolvedValueOnce([center]).mockResolvedValueOnce({ appointment: active, history });
  patch.mockResolvedValueOnce({ ...active, notes: 'Test note', paymentTiming: 'pre' });
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('Notes and payment')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Edit' }));
  await fireEvent.changeText(screen.getByLabelText('Notes'), 'Test note');
  await fireEvent.press(screen.getByLabelText('Payment timing, After consultation'));
  await fireEvent.press(await screen.findByText('Before consultation'));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() =>
    expect(patch).toHaveBeenCalledWith(prefix + '/centers/' + centerId + '/appointments/' + id, {
      notes: 'Test note',
      paymentTiming: 'pre',
    }),
  );
});

it('shares the live profile with navigation and opens the centre settings route', async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  const wrapper = makeWrapper(createTestContext());
  const { result } = await renderHook(() => useProviderIdentity(), { wrapper });
  await waitFor(() =>
    expect(result.current.data).toMatchObject({ userName: 'Test Practitioner', initials: 'TP' }),
  );
  await render(<SettingsScreen />, { wrapper });
  expect(await screen.findByText('Automatically confirm bookings')).toBeTruthy();
});

it('reads the profile and settings in the shapes dev2 returns', async () => {
  const signal = new AbortController().signal;
  const get = jest.mocked(getJson);
  get.mockReset();
  get.mockResolvedValueOnce({
    ...profile.provider,
    associations: [
      { associationId, centerId, status: 'ACTIVE', publicVisibility: true, calendarDelegation: 'FRONT_DESK' },
    ],
  });
  expect((await getPortalProfile(signal)).associations).toEqual([
    { id: associationId, centerId, status: 'ACTIVE', visible: true, delegated: true },
  ]);
  get.mockResolvedValueOnce({
    settings: [
      { associationId, siteId: id, canPrescribe: false },
      { associationId, siteId: null, canPrescribe: true },
    ],
  });
  expect(await getRights(associationId, signal)).toEqual({ canPrescribe: true });
  get
    .mockResolvedValueOnce({ settings: [] })
    .mockResolvedValueOnce({ canPrescribe: true, canEditCalendar: true });
  expect(await getRights(associationId, signal)).toEqual({ canPrescribe: true, canEditCalendar: true });
  expect(get).toHaveBeenLastCalledWith(expect.stringMatching(/\/rights$/), undefined, { signal });
});

it('offers the appointments and settings of the selected centre', async () => {
  const push = jest.requireMock('expo-router').router;
  jest
    .mocked(getJson)
    .mockImplementation(async url => (url.endsWith('/me/centers') ? { items: [center] } : profile));
  await render(<PortalCenters />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByRole('button', { name: 'Center settings' }));
  expect(push.push).toHaveBeenCalledWith('/settings');
  await fireEvent.press(screen.getByRole('button', { name: 'View appointments' }));
  expect(push.navigate).toHaveBeenCalledWith({
    pathname: '/appointments',
    params: { centerId, view: 'today', request: expect.any(String) },
  });
});

it('retries missing centres and resets the agenda filter when the doctor switches', async () => {
  get.mockResolvedValueOnce([]);
  await render(<ProviderAgenda />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('No active centers')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Try again'));
  await fireEvent.press(await screen.findByLabelText('Status, All statuses'));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmed' }));
  expect(await screen.findByLabelText('Status, Confirmed')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Active center, First centre'));
  await fireEvent.press(screen.getByRole('button', { name: 'Second centre' }));
  expect(await screen.findByLabelText('Active center, Second centre')).toBeOnTheScreen();
  expect(screen.getByLabelText('Status, All statuses')).toBeOnTheScreen();
});

it('opens the selected centre agenda from the combined centre totals', async () => {
  const context = createTestContext();
  await render(<PortalCenters />, { wrapper: makeWrapper(context) });
  expect(await screen.findByText('All centers')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Second centre'));
  expect(context.store.getState().session.selectedCenterId).toBe(secondId);
});

it('shows matching practice details and links to the active center and preferences', async () => {
  get.mockImplementation(async url => {
    if (url.endsWith('/countries')) return [{ id: centerId, nameFr: 'France' }];
    if (url.endsWith('/provider-types')) return [{ id: secondId, nameFr: 'Médecin', nameEn: 'Doctor' }];
    if (url.endsWith('/me/centers')) return [center];
    return { ...profile, provider: { ...profile.provider, countryId: centerId, providerTypeId: secondId } };
  });
  await render(<PortalProfile />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('Doctor')).toBeOnTheScreen();
  expect(await screen.findByText('France')).toBeOnTheScreen();
  expect(screen.queryByText('Phone')).toBeNull();
  const router = jest.requireMock('expo-router').router;
  await fireEvent.press(screen.getByText('First centre'));
  expect(router.push).toHaveBeenCalledWith('/centers');
  await fireEvent.press(screen.getByText('Settings'));
  expect(router.push).toHaveBeenCalledWith('/settings');
});

it('distinguishes unknown center status and links directly to pending approvals', async () => {
  get.mockImplementation(async url =>
    url.endsWith('/me/centers') ? [center] : { ...profile, associations: [] },
  );
  await render(<PortalCenters />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findAllByText('Unavailable')).toHaveLength(2);
  await fireEvent.press(screen.getByText('Needs approval'));
  expect(jest.requireMock('expo-router').router.navigate).toHaveBeenCalledWith({
    pathname: '/appointments',
    params: { centerId, view: 'approvals', request: expect.any(String) },
  });
});

it('keeps edits on rejection, retries and preserves untouched settings on a partial response', async () => {
  await render(<PortalSettings />, { wrapper: makeWrapper(createTestContext()) });
  const toggle = await screen.findByRole('switch', { name: 'Write prescriptions' });
  expect(screen.queryByText('Administration')).toBeNull();
  await fireEvent.press(toggle);
  await fireEvent.press(toggle);
  expect(screen.queryByText('Save changes')).toBeNull();
  await fireEvent.press(toggle);
  patch.mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce({ rights: { canPrescribe: false } });
  await fireEvent.press(screen.getByText('Save changes'));
  expect(await screen.findByText(/Could not save/)).toBeOnTheScreen();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(3);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  expect(screen.getByRole('switch', { name: 'Write prescriptions', checked: false })).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Save changes'));
  expect(await screen.findByText('Settings saved')).toBeOnTheScreen();
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(2);
  expect(Haptics.notificationAsync).toHaveBeenLastCalledWith(Haptics.NotificationFeedbackType.Success);
  expect(screen.getByRole('switch', { name: 'Book appointments', checked: true })).toBeOnTheScreen();
  expect(screen.queryByText('Save changes')).toBeNull();
});

it('asks before discarding edits when switching centers', async () => {
  const alert = jest.spyOn(RN.Alert, 'alert').mockImplementation(() => undefined);
  const context = createTestContext();
  await render(<PortalSettings />, { wrapper: makeWrapper(context) });
  await fireEvent.press(await screen.findByText('Write prescriptions'));
  await fireEvent.press(screen.getByLabelText('Active center, First centre'));
  await fireEvent.press(screen.getByRole('button', { name: 'Second centre' }));
  expect(alert.mock.calls[0]?.[0]).toBe('Discard changes?');
  expect(screen.getByText('Save changes')).toBeOnTheScreen();
  await act(async () => {
    alert.mock.calls[0]?.[2]?.[1]?.onPress?.();
  });
  expect(await screen.findByLabelText('Active center, Second centre')).toBeOnTheScreen();
  expect(screen.queryByText('Save changes')).toBeNull();
  expect(patch).not.toHaveBeenCalled();
});

it('keeps the active center and save action reachable in landscape with large text', async () => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width: 740, height: 320, fontScale: 1.6, scale: 2 });
  await render(<PortalSettings />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByLabelText('Active center, First centre')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText('Book appointments'));
  expect(screen.getByText('Save changes')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Book appointments'));
  expect(screen.queryByText('Save changes')).toBeNull();
});

it('rejects an update response that does not confirm the requested value', async () => {
  patch.mockResolvedValueOnce({ rights });
  await expect(updateRights(associationId, { canPrescribe: false })).rejects.toThrow();
});

it.each([320, 402, 1024])('shows the saved payment timing, cancels edits and clears only timing at width %i', async width => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
    width, height: width === 1024 ? 768 : 850, fontScale: width === 320 ? 1.4 : 1, scale: 2,
  });
  const active = { ...visit, status: 'confirmed', notes: 'Example note', paymentTiming: 'pre' };
  const cleared = { ...active, paymentTiming: null };
  get.mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [center];
    return { appointment: patch.mock.calls.length ? cleared : active, history };
  });
  patch.mockResolvedValueOnce(cleared);
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  const edit = async () => fireEvent.press(await screen.findByRole('button', { name: 'Edit' }));
  const open = async () => fireEvent.press(screen.getByLabelText('Payment timing, Before consultation'));
  await edit();
  expect(screen.getByText('Save')).toBeDisabled();
  await open();
  expect(screen.getByRole('button', { name: 'Before consultation', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'After consultation' }));
  expect(screen.getByLabelText('Payment timing, After consultation')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(patch).not.toHaveBeenCalled();
  await edit();
  await open();
  await fireEvent.press(screen.getByRole('button', { name: 'Not set' }));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(patch).toHaveBeenCalledWith(
    prefix + '/centers/' + centerId + '/appointments/' + id, { paymentTiming: null },
  ));
  expect(await screen.findByText('Edit')).toBeOnTheScreen();
  expect(screen.getByText('Not set')).toBeOnTheScreen();
  expect(screen.getByText('Example note')).toBeOnTheScreen();
});

it('switches the shared active center directly from the drawer', async () => {
  const context = createTestContext();
  await render(<DrawerCenter />, { wrapper: makeWrapper(context) });
  await fireEvent.press(await screen.findByLabelText('Active center, First centre'));
  await fireEvent.press(await screen.findByRole('button', { name: 'Second centre' }));
  expect(await screen.findByLabelText('Active center, Second centre')).toBeOnTheScreen();
  expect(context.store.getState().session.selectedCenterId).toBe(secondId);
});

it('shows a single drawer center without a switch action', async () => {
  get.mockResolvedValueOnce([center]);
  await render(<DrawerCenter />, { wrapper: makeWrapper(createTestContext(), 'dark') });
  expect(await screen.findByText('First centre')).toBeOnTheScreen();
  expect(screen.queryByText('Switch')).toBeNull();
});

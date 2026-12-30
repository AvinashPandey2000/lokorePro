import * as Haptics from 'expo-haptics';
import * as clock from '@/hooks/useClock';
import { AppError } from '@/core/api/appError';
import { router } from 'expo-router';
import { TodayPanel } from '@/features/dashboard/components/TodayPanel';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as RN from 'react-native';

import { getJson, postJson, patchJson } from '@/core/api/client';
import { darkTheme, lightTheme } from '@/theme';
import { changeLanguage } from '@/core/i18n';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { getCenters, getVisit, getVisits, parseVisit, saveVisit, slotTime } from '../api/providerService';
import { ProviderDashboard } from '@/features/dashboard/components/ProviderDashboard';
import { ProviderAgenda, ProviderDetail } from '../components/ProviderAgenda';
import { adjacentDay } from '../components/AgendaDay';
import { RescheduleScreen } from '../components/RescheduleScreen';
import { BookingForm } from '../components/BookingForm';
import { PaymentTimingField } from '../components/PaymentTimingField';
import { BookingHeader } from '../components/BookingLayout';
import { VisitDate, VisitFacts, slotLabel, today } from '../components/VisitFacts';

jest.mock('@/core/api/client', () => ({ getJson: jest.fn(), postJson: jest.fn(), patchJson: jest.fn() }));
const centerId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const patientId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const serviceId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const center = {
  centerId,
  associationId: serviceId,
  centerName: 'Test centre',
  pendingApprovalToday: 1,
  totalToday: 1,
};
const timing = {
  appointmentDate: '2099-01-23',
  startTime: '09:30',
  durationMinutes: 20,
  consultationMode: 'f2f' as const,
};
const visit = {
  id,
  centerId,
  patientId,
  serviceId,
  patientName: 'Example Patient',
  reference: 'TEST-1',
  status: 'to_approve',
  ...timing,
};
const signal = new AbortController().signal;
const initialWindow = RN.Dimensions.get('window');
beforeAll(async () => {
  await changeLanguage('en');
});
beforeEach(() => {
  jest.clearAllMocks();
});
afterEach(() => {
  jest.restoreAllMocks();
  RN.Dimensions.set({ window: initialWindow });
});

it('reads centre, page and detail only in the requested centre', async () => {
  jest
    .mocked(getJson)
    .mockResolvedValueOnce([center])
    .mockResolvedValueOnce({ total: 1, items: [visit] })
    .mockResolvedValueOnce({ appointment: visit });
  expect(await getCenters(signal)).toEqual([center]);
  expect((await getVisits(centerId, { offset: 0 }, signal)).total).toBe(1);
  expect(await getVisit(centerId, id, signal)).toMatchObject(visit);
  expect(() => parseVisit(visit, id)).toThrow();
  expect(() => parseVisit({ ...visit, status: 'other' }, centerId)).toThrow();
  await expect(getVisit(centerId, '../', signal)).rejects.toThrow();
});
it('converts decimal hours and rejects out-of-day slots', () => {
  expect(slotTime(9.5)).toBe('09:30');
  expect(slotTime(14.25)).toBe('14:15');
  for (const value of [-1, 24, NaN, null]) expect(() => slotTime(value)).toThrow();
});
it('patches only the selected status or complete new timing', async () => {
  jest
    .mocked(patchJson)
    .mockResolvedValueOnce({ ...visit, status: 'confirmed' })
    .mockResolvedValueOnce({ ...visit, status: 'rescheduled' });
  expect((await saveVisit(centerId, { kind: 'status', id, status: 'confirmed' })).status).toBe('confirmed');
  const url = '/loktore-centerprovider/api/v1/provider/centers/' + centerId + '/appointments/' + id;
  expect(patchJson).toHaveBeenCalledWith(url, { status: 'confirmed' });
  await saveVisit(centerId, { kind: 'move', id, timing });
  expect(patchJson).toHaveBeenCalledWith(url, { status: 'rescheduled', ...timing });
  await expect(saveVisit(centerId, { kind: 'book', patientId: '', serviceId, timing })).rejects.toThrow();
  expect(postJson).not.toHaveBeenCalled();
  jest.mocked(patchJson).mockResolvedValueOnce(visit);
  await expect(saveVisit(centerId, { kind: 'status', id, status: 'confirmed' })).rejects.toThrow();
});

it('keeps standalone date and inline payment controls usable outside the new flow', async () => {
  const pay = jest.fn();
  const change = jest.fn();
  await render(
    <>
      <VisitDate future date={timing.appointmentDate} onChange={change} />
      <PaymentTimingField inline value="none" onChange={pay} />
    </>,
    { wrapper: makeWrapper(createTestContext()) },
  );
  await fireEvent.press(screen.getByLabelText('Appointment date, 23/01/2099'));
  await fireEvent.press(await screen.findByText('Done'));
  expect(change).toHaveBeenCalledWith(timing.appointmentDate);
  expect(screen.getByRole('button', { name: 'Not set', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Before consultation' }));
  expect(pay).toHaveBeenCalledWith('pre');
});

async function nextQuestion() {
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
}

it.each([320, 430, 844, 1024])(
  'reviews available slots and shows actual approval state at width %i',
  async width => {
    jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height: width === 844 ? 390 : 760, fontScale: 1.2, scale: 2 });
    jest.mocked(getJson).mockImplementation(async url => {
      if (url.endsWith('booking-services'))
        return {
          consultationModes: ['f2f'],
          services: [{ id: serviceId, name: 'Example service', minutes: 20, price: 500, currency: 'XOF' }],
        };
      if (url.endsWith('booking-slots'))
        return [
          { hour: 9.5, extra: false },
          { hour: 11, extra: true },
        ];
      return { items: [], total: 0 };
    });
    jest.mocked(postJson).mockResolvedValue(visit);
    const done = jest.fn();
    await render(
      <BookingForm center={center} initialDate={timing.appointmentDate} onDone={done} onClose={jest.fn()} />,
      { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') },
    );
    expect(await screen.findByText('Who is this appointment for?')).toBeOnTheScreen();
    expect(screen.getByText('Test centre')).toBeOnTheScreen();
    expect(screen.queryByText('Example service')).toBeNull();
    await fireEvent.changeText(await screen.findByLabelText('Centre patient ID'), 'invalid');
    expect(screen.getByText('Continue')).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Centre patient ID'), patientId);
    await nextQuestion();
    expect(screen.getByText('What’s the visit for?')).toBeOnTheScreen();
    expect(screen.queryByText('Continue')).toBeNull();
    expect(await screen.findByText('20 min · 500 XOF')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Example service'));
    expect(screen.getByText('Choose a date and time')).toBeOnTheScreen();
    expect(screen.getByText('In person')).toBeOnTheScreen();
    expect(await screen.findByLabelText('11:00 · Overbooking')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Next day'));
    expect(screen.getByRole('button', {name:/24 January 2099/, selected:true})).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText(/23 January 2099/));
    await fireEvent.press(screen.getByLabelText(/^Appointment date,/));
    await fireEvent.press(await screen.findByText('Done'));
    await fireEvent.press(await screen.findByText('09:30'));
    expect(screen.getByText('Check your details')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Payment timing, Not set'));
    await fireEvent.press(screen.getByRole('button', { name: 'After consultation' }));
    const notesLabel='Notes for the centre (optional)';
    await fireEvent.changeText(screen.getByLabelText(notesLabel),'draft');
    await fireEvent.press(screen.getByText('Change'));
    expect(screen.getByText('Choose a date and time')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('09:30'));
    expect(screen.getByLabelText(notesLabel).props.value).toBe('draft');
    await fireEvent.changeText(screen.getByLabelText(notesLabel),'');
    await fireEvent.press(screen.getByLabelText('Payment timing, After consultation'));
    await fireEvent.press(screen.getByRole('button', { name: 'Not set' }));
    for (let i=0;i<3;i++) await fireEvent.press(screen.getByLabelText('Back'));
    expect(screen.getByLabelText('Centre patient ID').props.value).toBe(patientId);
    await nextQuestion();
    await fireEvent.press(screen.getByText('Example service'));
    await fireEvent.press(await screen.findByText('09:30'));
    expect(postJson).not.toHaveBeenCalled();
    await fireEvent.press(await screen.findByText('Confirm appointment'));
    await waitFor(() => expect(postJson).toHaveBeenCalledTimes(1));
    expect(postJson).toHaveBeenCalledWith(
      '/loktore-centerprovider/api/v1/provider/centers/' + centerId + '/appointments',
      { patientId, serviceId, amount: 500, isOverbooked: false, ...timing },
    );
    expect(await screen.findByText('Needs approval')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Appointments' })).toBeNull();
    expect(done).toHaveBeenCalledWith(timing.appointmentDate);
  },
);
it('searches a long service list and handles Android Back without losing the patient', async () => {
  const listeners = jest.spyOn(RN.BackHandler, 'addEventListener');
  const services = Array.from({ length: 6 }, (_, index) => ({
    id: serviceId.slice(0, -1) + index,
    name: 'Service ' + index,
    minutes: 20,
    price: 500,
  }));
  jest.mocked(getJson).mockImplementation(async url =>
    url.endsWith('booking-services') ? { services, consultationModes: ['f2f'] } : { items: [], total: 0 },
  );
  await render(<BookingForm center={center} initialDate={today()} onDone={jest.fn()} onClose={jest.fn()} />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.changeText(await screen.findByLabelText('Centre patient ID'), patientId);
  await nextQuestion();
  await fireEvent.changeText(await screen.findByLabelText('Search services'), 'Service 5');
  expect(screen.queryByText('Service 0')).toBeNull();
  await fireEvent.press(screen.getByText('Service 5'));
  expect(screen.getByText('Service 5')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Back'));
  const goBack = listeners.mock.calls.at(-1)?.[1];
  await act(async () => { expect(goBack?.({ type: 'hardwareBackPress', timeStamp: 1 })).toBe(true); });
  expect(screen.getByLabelText('Centre patient ID').props.value).toBe(patientId);
  expect(postJson).not.toHaveBeenCalled();
});

it('explains empty lists without offering a submit', async () => {
  jest.mocked(getJson).mockResolvedValue({ consultationModes: [], services: [], items: [], total: 0 });
  await render(<BookingForm center={center} initialDate={today()} onDone={jest.fn()} onClose={jest.fn()} />, {
    wrapper: makeWrapper(createTestContext()),
  });
  expect(await screen.findByText('No services available.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
});

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    centerId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  }),
}));
jest.mock('@/components/shell/AppShellScreen', () => {
  const { Pressable } = jest.requireActual<typeof RN>('react-native');
  return {
    AppShellScreen: ({ children, chrome, footer, header, floatingAction, onBack }: import('@/components/shell/AppShellScreen').AppShellScreenProps) =>
      <>
        {!header && onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} /> : null}
        {header}{chrome}{children}{footer}{floatingAction}
      </>,
  };
});

it('retries an empty centre list and refreshes the dashboard after a change', async () => {
  const results = [[], [center], [{ ...center, centerName: 'Updated centre' }]];
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return results.shift();
    if (url.endsWith('/settings')) return { canBookAppointments: false };
    return { items: [], total: 0 };
  });
  await render(<ProviderDashboard />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByText('Try again'));
  expect(await screen.findAllByText('Test centre')).toHaveLength(1);
  expect(screen.queryByText('Switch')).toBeNull();
  expect(screen.getByText('Active center')).toBeOnTheScreen();
  expect(await screen.findByText('No upcoming confirmed visits today')).toBeTruthy();
  expect(screen.queryByText('Book visit')).toBeNull();
  await fireEvent.press(await screen.findByLabelText('Refresh'));
  expect(await screen.findAllByText('Updated centre')).toHaveLength(1);
  expect(screen.queryByText('Test centre')).toBeNull();
});

it('limits the booking header to two lines and keeps the full center name for accessibility', async () => {
  const name = 'University Hospital and Community Health Center for Outpatient Consultations';
  await render(<BookingHeader title="Book appointment" center={name} back={jest.fn()} disabled={false} />,
    { wrapper: makeWrapper(createTestContext()) });
  const heading = screen.getByRole('header', { name });
  expect(heading.props.numberOfLines).toBe(2);
  expect(heading.props.ellipsizeMode).toBe('tail');
  expect(heading).toHaveStyle({ lineHeight: lightTheme.typography.h3.lineHeight });
});

it('groups the local start time with the date and shows duration separately', async () => {
  RN.Dimensions.set({ window: { width: 320, height: 568, fontScale: 1.3, scale: 2 } });
  const item = parseVisit({
    ...visit, appointmentDate: '2026-12-30', startTime: '06:30', durationMinutes: 15,
  }, centerId);
  await render(<VisitFacts visit={item} onPress={jest.fn()} />, { wrapper: makeWrapper(createTestContext(), 'dark') });
  const card = screen.getByRole('button', { name: /Wed 30 Dec 2026 · 06:30, 15 min/ });
  expect(within(card).getByText('Wed 30 Dec 2026 · 06:30')).toBeOnTheScreen();
  expect(within(card).getByText('15 min')).toBeOnTheScreen();
  expect(card).toHaveStyle({ padding: darkTheme.spacing.md, gap: darkTheme.spacing.sm });
  expect(within(card).getByText('Needs approval')).toBeOnTheScreen();
  expect(within(card).queryByText('06:30-06:45')).toBeNull();
});

it('keeps the local appointment date when a visit ends after midnight', async () => {
  await render(<VisitFacts visit={parseVisit({ ...visit, status: 'confirmed', startTime: '23:55' }, centerId)} onPress={jest.fn()} />,
    { wrapper: makeWrapper(createTestContext()) });
  expect(screen.getByText('Fri 23 Jan 2099 · 23:55')).toBeOnTheScreen();
  expect(screen.getByText('20 min')).toBeOnTheScreen();
});

it('shows centre counters, the daily list and the appointment review', async () => {
  const context = createTestContext();
  const wrapper = makeWrapper(context);
  let status = 'to_approve';
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('/appointments')) return { items: [{ ...visit, status }], total: 1 };
    return { appointment: { ...visit, status } };
  });
  jest.mocked(patchJson).mockImplementation(async () => {
    status = 'confirmed';
    return { ...visit, status };
  });
  const page = await render(<ProviderDashboard />, { wrapper });
  expect(await screen.findAllByText('Test centre')).toHaveLength(1);
  const search = screen.getByLabelText('Search patients or appointments');
  await fireEvent.changeText(search, 'TEST-1');
  await fireEvent.press(await screen.findByRole('button', { name: /Example Patient.*TEST-1/ }));
  expect(search.props.value).toBe('');
  expect(router.push).toHaveBeenCalledWith({ pathname: '/appointment/[id]', params: { id, centerId } });
  await fireEvent.press(screen.getByRole('button', { name: 'Appointments: 1' }));
  expect(context.store.getState().session.selectedCenterId).toBe(centerId);
  await page.rerender(<ProviderAgenda />);
  expect(await screen.findByText('Example Patient')).toBeTruthy();
  expect(screen.getByText('Fri 23 Jan 2099 · 09:30')).toBeOnTheScreen();
  expect(screen.getByText('20 min')).toBeOnTheScreen();
  expect(screen.queryByText('TEST-1')).toBeNull();
  expect(screen.getByRole('button', { name: /Example Patient/ }).props.accessibilityLabel).not.toContain('TEST-1');
  await page.rerender(<ProviderDetail />);
  expect(await screen.findByText('TEST-1')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText('Confirm appointment'));
  expect(await screen.findByText('Confirmed')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel appointment' }));
  expect(screen.getByText('Cancel this appointment?')).toBeOnTheScreen();
  expect(screen.getByText('This action cannot be undone.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep visit' }));
  expect(screen.queryByText('Yes, cancel')).toBeNull();
  expect(patchJson).toHaveBeenCalledTimes(1);
});

it('rejects invalid history, missing associations and unsafe detail updates', async () => {
  jest.mocked(getJson)
    .mockResolvedValueOnce([{ ...center, associationId: null }])
    .mockResolvedValueOnce({ appointment: visit, history: [{ id, event: 'Created', createdAt: 'invalid' }] })
    .mockResolvedValueOnce({ appointment: { ...visit, id: serviceId } });
  await expect(getCenters(signal)).rejects.toThrow();
  await expect(getVisit(centerId, id, signal)).rejects.toThrow();
  await expect(getVisit(centerId, id, signal)).rejects.toThrow();
  for (const changes of [{}, { notes: 'x'.repeat(2001) }]) {
    await expect(saveVisit(centerId, { kind: 'details', id, changes })).rejects.toThrow();
  }
  await expect(saveVisit(centerId, { kind: 'move', id, timing: { ...timing, startTime: '25:00' } })).rejects.toThrow();
  expect(patchJson).not.toHaveBeenCalled();
});

it('pages through centre patients and clears the selection for manual entry', async () => {
  jest.mocked(getJson).mockImplementation(async (url, params) =>
    url.endsWith('/appointments')
      ? { items: [params?.offset ? visit : { ...visit, patientName: 'Other' }], total: 2 }
      : { services: [], consultationModes: [] },
  );
  await render(<BookingForm center={center} initialDate={today()} onDone={jest.fn()} onClose={jest.fn()} />, {
    wrapper: makeWrapper(createTestContext()),
  });
  expect(screen.queryByText('More patients')).toBeNull();
  await fireEvent.changeText(await screen.findByLabelText('Search patients'), 'example');
  await waitFor(() => expect(getJson).toHaveBeenCalledWith(
    expect.stringContaining('/appointments'), { offset: 1, limit: 50 }, expect.anything(),
  ));
  expect(await screen.findByLabelText('Example Patient')).toBeOnTheScreen();
  expect(screen.queryByText('DOB unavailable')).toBeNull();
  expect(screen.queryByText(/ID · …/)).toBeNull();
  await fireEvent.press(await screen.findByText('Example Patient'));
  await fireEvent.press(screen.getByText('Enter patient ID'));
  expect(screen.getByLabelText('Centre patient ID').props.value).toBe('');
});

it('lets a centre administrator search the patient directory while booking', async () => {
  const accountId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/accounts/me')) return { id: accountId, email: 'admin@example.test', roles: ['CENTER_ADMIN'] };
    if (url.endsWith('/patients') && params?.search === 'Dir' && !params.page)
      return { items: [{ id: serviceId, centerId, fullName: 'Directory Example' }], totalPages: 2 };
    if (url.endsWith('/patients'))
      return { items: [{ id: patientId, centerId, fullName: 'Directory Patient', dateOfBirth: '1983-12-23T23:00:00-05:00', phoneE164: '+22670000000' }] };
    return { items: [], total: 0, services: [], consultationModes: [] };
  });
  await render(<BookingForm center={center} initialDate={today()} onDone={jest.fn()} onClose={jest.fn()} />, {
    wrapper: makeWrapper(createTestContext()),
  });
  await fireEvent.changeText(await screen.findByLabelText('Search patients'), 'Dir');
  await waitFor(() =>
    expect(getJson).toHaveBeenCalledWith(
      '/loktore-centerprovider/api/v1/centers/' + centerId + '/patients',
      { accountId, search: 'Dir', limit: 50 },
      expect.anything(),
    ),
  );
  expect(await screen.findByText('23 Dec 1983')).toBeOnTheScreen();
  expect(screen.queryByText('ID · …bbbbbb')).toBeNull();
  await fireEvent.press(await screen.findByText(/^Directory Patient/));
  expect(getJson).toHaveBeenCalledWith(
    expect.stringContaining('/patients'), { accountId, search: 'Dir', limit: 50, page: 2 }, expect.anything(),
  );
  expect(screen.getByLabelText(/^Directory Patient, 23 Dec 1983/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Search patients'), 'Other');
  expect(screen.queryByRole('button', { name: /^Directory Patient, 23 Dec 1983/ })).toBeNull();
});

it.each([320, 430, 1024])('opens the earliest upcoming confirmed visit across pages at %i', async width => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height: 800, fontScale: 1.2, scale: 2 });
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/settings')) return { canBookAppointments: true };
    const confirmed = { ...visit, status: 'confirmed' };
    const items = params?.offset ? [{ ...confirmed, familyMemberName: 'Sample dependent' }] : [
      { ...confirmed, startTime: '09:00' },
      { ...confirmed, startTime: '11:00' },
      { ...confirmed, status: 'cancelled', startTime: '09:20' },
      { ...visit, startTime: '09:25' },
    ];
    return { items, total: 5 };
  });
  await render(<TodayPanel center={center} date={timing.appointmentDate} time="09:15" />,
    { wrapper: makeWrapper(createTestContext(), width === 320 ? 'dark' : 'light') });
  await fireEvent.press(await screen.findByText('Sample dependent'));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/appointment/[id]', params: { id, centerId } });
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText('Schedule'));
  expect(router.navigate).toHaveBeenCalledWith('/schedule');
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(2);
  await fireEvent.press(screen.getByText('Book visit'));
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(3);
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  expect(router.push).toHaveBeenCalledWith({ pathname: '/book-visit', params: { centerId } });
});

it('offers a retry instead of presenting an incomplete day as an empty schedule', async () => {
  let attempts = 0;
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/settings')) return { canBookAppointments: false };
    return { items: [], total: attempts++ === 0 ? 3 : 0 };
  });
  await render(<TodayPanel center={center} date={timing.appointmentDate} time="09:15" />,
    { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByText('Retry appointments'));
  expect(await screen.findByText('No upcoming confirmed visits today')).toBeTruthy();
  expect(screen.queryByText('Book visit')).toBeNull();
});


it('switches centres on the dashboard and uses the selected centre for visits and totals', async () => {
  const context = createTestContext();
  const other = { ...center, centerId: id, associationId: patientId, centerName: 'North clinic', totalToday: 7, pendingApprovalToday: 3 };
  const extra = [1, 2, 3, 4].map(n => ({
    ...center, centerId: centerId.slice(0, -1) + n, centerName: 'Clinic ' + n,
  }));
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [center, other, ...extra];
    if (url.endsWith('/settings')) return { canBookAppointments: false };
    return { items: [], total: 0 };
  });
  await render(<ProviderDashboard />, { wrapper: makeWrapper(context) });
  const trigger = await screen.findByLabelText('Active center, Test centre');
  expect(trigger).toHaveStyle({ alignItems: 'stretch', gap: 0, paddingTop: lightTheme.spacing.md });
  expect(within(trigger).getByText('Switch')).toHaveStyle({ lineHeight: lightTheme.typography.subtext.lineHeight });
  expect(screen.getByLabelText('Appointments: 1')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Search patients or appointments'), 'example');
  const refresh = screen.getByRole('button', { name: 'Refresh' });
  expect(within(trigger).queryByLabelText('Refresh')).toBeNull();
  const requests = () => jest.mocked(getJson).mock.calls.filter(([url]) => url.endsWith('/me/centers')).length;
  const before = requests();
  await fireEvent.press(refresh);
  await waitFor(() => expect(requests()).toBe(before + 1));
  expect(screen.queryByLabelText('Search')).toBeNull();
  await fireEvent.press(trigger);
  expect(screen.getByRole('button', { name: 'Test centre', selected: true })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Search'), 'north');
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'North clinic' }));
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  expect(context.store.getState().session.selectedCenterId).toBe(id);
  expect(screen.getByLabelText('Active center, North clinic')).toBeOnTheScreen();
  expect(screen.getByLabelText('Search patients or appointments').props.value).toBe('');
  expect(screen.getByLabelText('Appointments: 7')).toBeOnTheScreen();
  expect(screen.getByLabelText('Needs approval: 3')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Appointments: 1')).toBeNull();
  await waitFor(() => expect(getJson).toHaveBeenCalledWith(
    expect.stringContaining('/centers/' + id + '/appointments'), expect.anything(), expect.anything(),
  ));
  await fireEvent.press(screen.getByLabelText('Active center, North clinic'));
  expect(screen.getByLabelText('Search').props.value).toBe('');
  await fireEvent.press(screen.getByRole('button', { name: 'North clinic', selected: true }));
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Search')).toBeNull();
});

it.each([
  [390, 844, 1, true],
  [402, 874, 1, true],
  [844, 390, 1, false],
  [320, 640, 1.6, false],
  [1024, 768, 1.2, true],
] as const)('keeps home actions accessible at %i × %i with font scale %s', async (width, height, fontScale, pinned) => {
  const centerName = 'University Hospital and Community Health Center for Outpatient Consultations';
  RN.Dimensions.set({ window: { width, height, fontScale, scale: 2 } });
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [{ ...center, centerName }];
    if (url.endsWith('/settings')) return { canBookAppointments: false };
    return { items: [], total: 0 };
  });
  await render(<ProviderDashboard />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  expect(await screen.findByText(centerName)).toBeOnTheScreen();
  expect(Boolean(screen.queryByTestId('home-centre'))).toBe(pinned);
  const card = screen.getByTestId(pinned ? 'home-centre' : 'center-card');
  const headingHeight = lightTheme.iconSize.md;
  expect(within(card).getByTestId('home-center-heading')).toHaveStyle({ minHeight: headingHeight });
  expect(lightTheme.spacing.md + headingHeight / 2).toBe(lightTheme.control.iconButton / 2);
  expect(within(card).getByText('Active center')).toHaveStyle({ lineHeight: lightTheme.typography.caption.lineHeight });
  expect(within(card).getByText(centerName).props.numberOfLines).toBeUndefined();
  expect(within(card).getByRole('button', { name: 'Refresh' })).toHaveStyle({ width: 44, height: 44 });
  for (const name of ['Appointments: 1', 'Needs approval: 1']) {
    expect(screen.getByRole('button', { name })).toHaveStyle({
      paddingVertical: lightTheme.spacing.sm, gap: lightTheme.spacing.xs,
    });
  }
  for (const [label, path] of [
    ['My Patients', '/patients'], ['Prescriptions', '/prescriptions'],
    ['My Centers', '/centers'], ['Invitations', '/invitations'],
  ]) {
    const shortcut = screen.getByRole('button', { name: label });
    expect(shortcut).toHaveStyle({ paddingVertical: lightTheme.spacing.sm, paddingHorizontal: lightTheme.spacing.md });
    await fireEvent.press(shortcut);
    expect(router.navigate).toHaveBeenCalledWith(path);
  }
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(4);
  await fireEvent.press(screen.getByRole('button', { name: 'Needs approval: 1' }));
  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/appointments', params: { centerId, view: 'approvals', request: expect.any(String) },
  });
});

it('keeps completed visits and refresh available without the appointment toolbar in prescriptions', async () => {
  const requests: unknown[] = [];
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('/settings')) return { canBookAppointments: true };
    requests.push(params);
    return { items: [{ ...visit, status: 'completed' }], total: 1 };
  });
  await render(<ProviderAgenda prescriptions />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('Completed visits (1)')).toBeOnTheScreen();
  expect(screen.queryByTestId('appointment-toolbar')).toBeNull();
  expect(screen.queryByLabelText('Next day')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Refresh' }));
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(requests[1]).toMatchObject({ status: 'completed', offset: 0 });
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(router.back).toHaveBeenCalled();
});

it('retains the approval filter while paging and refreshing today’s appointments', async () => {
  const requests: unknown[] = [];
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('/settings')) return { canBookAppointments: false };
    requests.push(params);
    return { items: [visit], total: 13 };
  });
  await render(<ProviderAgenda />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.press(await screen.findByLabelText('Status, All statuses'));
  expect(screen.queryByTestId('book-visit-fab')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Needs approval' }));
  await fireEvent.press(await screen.findByText('Next'));
  await fireEvent.press(await screen.findByText('Previous'));
  await fireEvent.press(await screen.findByRole('button', { name: 'Refresh' }));
  await waitFor(() => expect(requests.slice(-3)).toEqual([0, 12, 0].map(offset =>
    expect.objectContaining({ date: today(), status: 'to_approve', offset }),
  )));
});

it('steps through calendar boundaries without going outside the picker range', () => {
  expect(adjacentDay('2028-03-01', -1)).toBe('2028-02-29');
  expect(adjacentDay('2026-12-31', 1)).toBe('2027-01-01');
  expect(adjacentDay('1900-01-01', -1)).toBe('1900-01-01');
  expect(adjacentDay('9999-12-31', 1)).toBe('9999-12-31');
});

it.each([320, 375, 390, 402, 1024])('changes day, retains status and restores the full list at width %i', async width => {
  RN.Dimensions.set({ window: { width, height: width === 1024 ? 768 : 840, fontScale: width === 320 ? 1.4 : 1, scale: 2 } });
  const requests: unknown[] = [];
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('/settings')) return { canBookAppointments: true };
    requests.push(params);
    return { items: [], total: 0 };
  });
  await render(<ProviderAgenda />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  expect(await screen.findByText('No appointments on this day')).toBeOnTheScreen();
  const arrowSize = lightTheme.control.iconButton;
  for (const label of ['Previous day', 'Next day']) {
    expect(screen.getByLabelText(label)).toHaveStyle({ width: arrowSize, height: arrowSize });
  }
  expect(screen.getByLabelText(/^Appointment date, Today/)).toHaveStyle({
    alignContent: 'center', alignItems: 'center', justifyContent: 'center', minHeight: arrowSize,
  });
  const toolbar = within(screen.getByTestId('appointment-toolbar'));
  expect(toolbar.getByRole('header')).toBeOnTheScreen();
  expect(toolbar.getByRole('button', { name: 'Refresh' })).toBeOnTheScreen();
  await fireEvent.press(toolbar.getByLabelText('Status, All statuses'));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmed' }));
  const theme = width === 1024 ? darkTheme : lightTheme;
  expect(screen.getByLabelText('Status, Confirmed')).toHaveStyle({
    backgroundColor: theme.colors.successSurface,
    minHeight: theme.control.buttonHeightCompact,
  });
  await fireEvent.press(await screen.findByLabelText('Next day'));
  expect(await screen.findByText('Tomorrow')).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Appointment date, Tomorrow/)).toHaveStyle({ paddingLeft: arrowSize });
  expect(screen.getByLabelText('Today')).toHaveStyle({ width: arrowSize });
  await waitFor(() => expect(requests.at(-1)).toMatchObject({
    date: adjacentDay(today(), 1), offset: 0, status: 'confirmed',
  }));
  await fireEvent.press(await screen.findByText('Show all statuses'));
  expect(screen.getByLabelText('Status, All statuses')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Book an appointment'));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/book-visit', params: { centerId, date: adjacentDay(today(), 1) },
  });
  await fireEvent.press(await screen.findByRole('button', { name: 'Today' }));
  await fireEvent.press(screen.getByLabelText('Previous day'));
  expect(await screen.findByText('Yesterday')).toBeOnTheScreen();
  expect(screen.getByText('Book an appointment')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText(/^Appointment date, Yesterday/));
  await fireEvent.press(await screen.findByText('Cancel'));
  expect(screen.getByText('Yesterday')).toBeOnTheScreen();
});

it('shows the selected status, sends each filter and clears it for All statuses', async () => {
  const requests: unknown[] = [];
  jest.mocked(getJson).mockImplementation(async (url, params) => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('/settings')) return { canBookAppointments: true };
    requests.push(params);
    return { items: [], total: 0 };
  });
  await render(<ProviderAgenda />, { wrapper: makeWrapper(createTestContext()) });
  await screen.findByText('No appointments on this day');
  let selected = 'All statuses';
  const options = [
    ['Needs approval', 'to_approve', 'warningSurface'],
    ['Pending', 'pending', 'warningSurface'],
    ['Confirmed', 'confirmed', 'successSurface'],
    ['Rescheduled', 'rescheduled', 'infoSurface'],
    ['Completed', 'completed', 'surfaceMuted'],
    ['Cancelled', 'cancelled', 'dangerSurface'],
    ['No-show', 'no_show', 'surfaceMuted'],
    ['All statuses', undefined, 'surface'],
  ] as const;
  for (const [label, status, surface] of options) {
    await fireEvent.press(screen.getByLabelText('Status, ' + selected));
    expect(screen.getByRole('button', { name: selected, selected: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: label, selected: false }));
    expect(screen.getByRole('button', { name: 'Status, ' + label, expanded: false })).toBeOnTheScreen();
    expect(screen.getByLabelText('Status, ' + label)).toHaveStyle({ backgroundColor: lightTheme.colors[surface] });
    if (!status) await fireEvent.press(await screen.findByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(requests.at(-1)).toMatchObject({ date: today(), status, offset: 0 }));
    selected = label;
  }
});

it.each(['confirmed', 'rescheduled'])('shows outcomes at the scheduled minute for a %s visit', async status => {
  const current = jest.spyOn(clock, 'useClock').mockReturnValue(new Date(2099, 0, 23, 9, 29, 59));
  jest.mocked(getJson).mockImplementation(async url =>
    url.endsWith('/me/centers') ? [center] : { appointment: { ...visit, status }, history: [] },
  );
  const detail = await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext()) });
  expect(await screen.findByText('Reschedule')).toBeOnTheScreen();
  expect(screen.getByText('Cancel visit')).toBeOnTheScreen();
  expect(screen.queryByText('Complete visit')).toBeNull();
  expect(screen.queryByText('Patient didn’t attend')).toBeNull();
  current.mockReturnValue(new Date(2099, 0, 23, 9, 30));
  await detail.rerender(<ProviderDetail />);
  expect(screen.getByText('Complete visit')).toBeOnTheScreen();
  expect(screen.getByText('Patient didn’t attend')).toBeOnTheScreen();
  expect(screen.queryByText('Write prescription')).toBeNull();
});

it.each([320, 402, 1024])('keeps the center and family member visible on the detail screen at width %i', async width => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
    width, height: width === 1024 ? 768 : 820, fontScale: width === 320 ? 1.5 : 1, scale: 2,
  });
  const centerName = 'Example university hospital and community outpatient center';
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [{ ...center, centerName }];
    return {
      appointment: { ...visit, familyMemberName: 'Example dependent', status: 'confirmed', appointmentDate: adjacentDay(today(), -1) },
      history: [{ id, event: 'Booking confirmed', createdAt: '2026-03-10T09:00:00Z' }],
    };
  });
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  expect(await screen.findByText('Example dependent')).toBeOnTheScreen();
  expect(screen.queryByText('Example Patient')).toBeNull();
  expect(screen.getByText(centerName)).toBeOnTheScreen();
  expect(screen.getByText('TEST-1')).toBeOnTheScreen();
  expect(screen.getByText('Booking confirmed')).toBeOnTheScreen();
  expect(screen.getByText('Complete visit')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Patient didn’t attend'));
  expect(screen.getByText('This action cannot be undone.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Back'));
  await fireEvent.press(screen.getByText('Edit'));
  expect(screen.getByText('Cancel visit')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Edit')).toBeOnTheScreen();
  expect(patchJson).not.toHaveBeenCalled();
});

it('keeps payment timing out of rescheduling and preserves the original visit', async () => {
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('booking-services')) return {
      consultationModes: ['f2f'],
      services: [{ id: serviceId, name: 'Example service', minutes: 20, price: 500, currency: 'XOF' }],
    };
    return [{ hour: 10, extra: false }];
  });
  const close = jest.fn();
  await render(
    <RescheduleScreen
      center={center}
      original={parseVisit({ ...visit, paymentTiming: 'post' }, centerId)}
      onClose={close}
    />,
    { wrapper: makeWrapper(createTestContext()) },
  );
  expect(await screen.findByText('Current appointment')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText('10:00 AM'));
  expect(screen.queryByText('Payment timing')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Review appointment' }));
  expect(screen.getByText('Step 2 / 2')).toBeOnTheScreen();
  expect(screen.queryByText('Payment timing')).toBeNull();
  await fireEvent.press(screen.getByText('Back'));
  await fireEvent.press(screen.getByText('Cancel'));
  expect(close).toHaveBeenCalledTimes(1);
  expect(patchJson).not.toHaveBeenCalled();
});

it.each([320, 402, 1024])('requires explicit cancellation for the displayed appointment at width %i', async width => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
    width, height: 820, fontScale: width === 320 ? 1.5 : 1, scale: 2,
  });
  let status = 'confirmed';
  jest.mocked(getJson).mockImplementation(async url =>
    url.endsWith('/me/centers') ? [center] : { appointment: { ...visit, status } },
  );
  jest.mocked(patchJson).mockImplementation(async () => {
    status = 'cancelled';
    return { ...visit, status };
  });
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  await fireEvent.press(await screen.findByRole('button', { name: 'Cancel appointment' }));
  expect(screen.getByText('23/01/2099 · 09:30')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Keep visit' })).toBeEnabled();
  expect(patchJson).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Yes, cancel' }));
  expect(await screen.findByText('Cancelled')).toBeOnTheScreen();
  expect(patchJson).toHaveBeenCalledTimes(1);
  expect(patchJson).toHaveBeenCalledWith(
    '/loktore-centerprovider/api/v1/provider/centers/' + centerId + '/appointments/' + id,
    { status: 'cancelled' },
  );
});

it.each([
  [320, false], [402, false], [1024, false], [402, true],
] as const)('reviews a new date and mode at width %i (save rejected: %s)', async (width, rejected) => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
    width, height: width === 1024 ? 500 : 820, fontScale: width === 320 ? 1.5 : 1, scale: 2,
  });
  const original = { ...visit, status: 'confirmed', siteId: serviceId };
  const next = adjacentDay(timing.appointmentDate, 1);
  const changes = { ...timing, appointmentDate: next, startTime: '18:00', consultationMode: 'tel', status: 'rescheduled' };
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('/me/centers')) return [center];
    if (url.endsWith('booking-services')) return {
      consultationModes: ['f2f', 'tel', 'dom'],
      services: [{ id: serviceId, name: 'Example service', minutes: 30, currency: 'XOF' }],
    };
    if (url.endsWith('booking-slots')) return [
      { hour: 18 }, { hour: 11.5 }, { hour: 10, extra: true }, { hour: 12 },
    ];
    return { appointment: jest.mocked(patchJson).mock.calls.length ? { ...original, ...changes } : original };
  });
  if (rejected) jest.mocked(patchJson).mockRejectedValueOnce(new AppError({ kind: 'validation', message: 'Unavailable' }));
  else jest.mocked(patchJson).mockResolvedValueOnce({ ...original, ...changes, patientName: null });
  await render(<ProviderDetail />, { wrapper: makeWrapper(createTestContext(), width === 1024 ? 'dark' : 'light') });
  await fireEvent.press(await screen.findByText('Reschedule'));
  expect(await screen.findByText('Morning')).toBeOnTheScreen();
  expect(screen.getByText('Afternoon')).toBeOnTheScreen();
  expect(screen.getByText('Evening')).toBeOnTheScreen();
  expect(screen.queryByText('10:00 AM')).toBeNull();
  await fireEvent.press(screen.getByText('Afternoon'));
  await fireEvent.press(screen.getByText('12:00 PM'));
  await fireEvent.press(screen.getByLabelText('Next day'));
  await fireEvent.press(await screen.findByText('Evening'));
  expect(await screen.findByText('6:00 PM')).toBeOnTheScreen();
  expect(screen.getByText('Review appointment')).toBeDisabled();
  expect(getJson).toHaveBeenCalledWith(expect.stringMatching(/booking-slots$/),
    { date: next, serviceId, siteId: serviceId }, expect.anything());
  await fireEvent.press(screen.getByText('Teleconsultation'));
  await fireEvent.press(screen.getByText('6:00 PM'));
  await fireEvent.press(screen.getByText('Review appointment'));
  expect(screen.getByText('23/01/2099 · 9:30 AM · 20 min')).toBeOnTheScreen();
  expect(screen.getByText('24/01/2099 · 6:00 PM · 20 min')).toBeOnTheScreen();
  expect(patchJson).not.toHaveBeenCalled();
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Confirm reschedule'));
  if (rejected) {
    await waitFor(() => expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error));
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Appointment rescheduled')).toBeNull();
    return;
  }
  expect(await screen.findByText('Appointment rescheduled')).toBeOnTheScreen();
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  expect(screen.getByText('Example Patient')).toBeOnTheScreen();
  expect(screen.getByText('EP', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('6:00 PM')).toBeOnTheScreen();
  expect(patchJson).toHaveBeenCalledTimes(1);
  expect(patchJson).toHaveBeenCalledWith(
    '/loktore-centerprovider/api/v1/provider/centers/' + centerId + '/appointments/' + id, changes,
  );
  await fireEvent.press(screen.getByText('Appointment detail'));
  expect(await screen.findByText('Rescheduled')).toBeOnTheScreen();
});

it.each([[320, 4], [402, 6], [1024, 6]])('previews two rows of slots at width %i and keeps a later selection visible', async (width, limit) => {
  RN.Dimensions.set({ window: { width, height: 820, fontScale: 1, scale: 2 } });
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('booking-services')) return {
      consultationModes: ['f2f'],
      services: [{ id: serviceId, name: 'Example service', minutes: 20, currency: 'XOF' }],
    };
    return Array.from({ length: 20 }, (_, i) => ({ hour: 13.5 + i / 4 }));
  });
  await render(<RescheduleScreen center={center} original={parseVisit(visit, centerId)} onClose={jest.fn()} />,
    { wrapper: makeWrapper(createTestContext()) });
  await screen.findByText('Afternoon');
  const visible = () => screen.getAllByRole('button', { name: /^\d{1,2}:\d\d [AP]M$/ });
  expect(visible()).toHaveLength(limit);
  expect(screen.getByRole('button', { name: 'Evening', expanded: false })).toBeOnTheScreen();
  expect(screen.queryByText('6:00 PM')).toBeNull();
  await fireEvent.press(screen.getByText('Show more (' + (14 - limit) + ')'));
  expect(visible()).toHaveLength(14);
  await fireEvent.press(screen.getByText('4:45 PM'));
  expect(screen.getByText('Selected date and time')).toBeOnTheScreen();
  expect(screen.getByText('Fri, 23 Jan 2099 · 4:45 PM')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Show less'));
  expect(visible()).toHaveLength(limit);
  expect(screen.getByRole('button', { name: '4:45 PM', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Evening'));
  expect(screen.queryByText('1:30 PM')).toBeNull();
  expect(visible()).toHaveLength(Math.min(6,limit));
  expect(screen.getByText('5:00 PM')).toBeOnTheScreen();
  if (limit === 6) expect(screen.queryByText(/Show more/)).toBeNull();
  await fireEvent.press(screen.getByText('Evening'));
  expect(screen.queryByText('6:00 PM')).toBeNull();
  expect(screen.getByText('Review appointment')).toBeEnabled();
});

it('formats patient-facing slot labels at midnight, noon and afternoon boundaries', () => {
  expect(['00:00','09:05','12:00','13:30','17:00','23:45'].map(slotLabel)).toEqual([
    '12:00 AM','9:05 AM','12:00 PM','1:30 PM','5:00 PM','11:45 PM',
  ]);
});

it('keeps the dependent identity on a sparse reschedule response and rejects identity changes', async () => {
  const original = parseVisit({ ...visit, familyMemberId: serviceId, familyMemberName: 'Example Child' }, centerId);
  const move = () => saveVisit(centerId, { kind: 'move', id, timing }, original);
  const saved = { ...visit, status: 'rescheduled', patientName: 'Updated Parent' };
  jest.mocked(patchJson).mockResolvedValueOnce(saved);
  expect(await move()).toMatchObject({
    patientName: 'Updated Parent',
    familyMemberId: serviceId,
    familyMemberName: 'Example Child',
  });
  for (const mismatch of [{ patientId: serviceId }, { familyMemberId: patientId }]) {
    jest.mocked(patchJson).mockResolvedValueOnce({ ...saved, ...mismatch });
    await expect(move()).rejects.toThrow();
  }
});

async function reviewBooking(extraOnRefresh = false, context = createTestContext()) {
  let requests = 0;
  jest.mocked(getJson).mockImplementation(async url => {
    if (url.endsWith('booking-services'))
      return {
        consultationModes: ['f2f', 'dom', 'tel'],
        services: [{ id: serviceId, name: 'Example service', minutes: 20, price: 500, currency: 'XOF' }],
      };
    if (url.endsWith('booking-slots'))
      return [{ hour: 9.5, extra: ++requests > 1 && extraOnRefresh, associationId: serviceId }];
    if (url.endsWith('/accounts/me'))
      return { id, email: 'provider@example.test', roles: ['HEALTHCARE_PROFESSIONAL'] };
    return { items: [{ ...visit, patientDateOfBirth: '1990-05-04' }], total: 1 };
  });
  const done = jest.fn();
  await render(
    <BookingForm center={center} initialDate={timing.appointmentDate} onDone={done} onClose={jest.fn()} />,
    { wrapper: makeWrapper(context) },
  );
  await fireEvent.press(await screen.findByLabelText('Example Patient, 4 May 1990'));
  await fireEvent.press(await screen.findByText('Example service'));
  expect(screen.getByText('How will the consultation take place?')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('In person'));
  await fireEvent.press(await screen.findByText('09:30'));
  await waitFor(() => expect(requests).toBeGreaterThanOrEqual(2));
  return done;
}

it('preserves the selected patient and service on a sparse booking response', async () => {
  jest.mocked(postJson).mockResolvedValueOnce({ ...visit, patientName: null, serviceName: null });
  await reviewBooking();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(4);
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  await fireEvent.press(await screen.findByText('Confirm appointment'));
  expect(await screen.findByText('Appointment saved')).toBeOnTheScreen();
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  expect(screen.getByText('Example Patient')).toBeOnTheScreen();
  expect(screen.getByText('Example service · In person')).toBeOnTheScreen();
  expect(postJson).toHaveBeenCalledTimes(1);
});

it('requires a fresh selection if the regular slot becomes an overbooking', async () => {
  await reviewBooking(true);
  expect(await screen.findByText('Select another time.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Confirm appointment' })).toBeDisabled();
  expect(postJson).not.toHaveBeenCalled();
});

it('returns to time selection on a slot refusal', async () => {
  jest.mocked(postJson).mockRejectedValueOnce(
    new AppError({ kind: 'validation', code: 'EQUIPMENT_UNAVAILABLE', message: 'Unavailable' }),
  );
  await reviewBooking();
  await fireEvent.press(await screen.findByText('Confirm appointment'));
  expect(await screen.findByText('Choose a date and time')).toBeOnTheScreen();
  expect(screen.getByText(/required equipment/)).toBeOnTheScreen();
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  expect(screen.queryByText('Confirm appointment')).toBeNull();
});

it('offers to check the chosen day instead of repeating an uncertain save', async () => {
  jest.mocked(postJson).mockRejectedValueOnce(new AppError({ kind: 'timeout', message: 'Timeout' }));
  const done = await reviewBooking();
  await fireEvent.press(await screen.findByText('Confirm appointment'));
  await fireEvent.press(await screen.findByText('Check schedule'));
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Warning);
  expect(done).toHaveBeenCalledWith(timing.appointmentDate);
  expect(postJson).toHaveBeenCalledTimes(1);
});

it('does not flag a slot removed during saving and opens the saved day once', async () => {
  const context = createTestContext();
  let complete: (value: typeof visit) => void = () => undefined;
  const pending = new Promise<typeof visit>(resolve => { complete = resolve; });
  jest.mocked(postJson).mockReturnValueOnce(pending);
  const done = await reviewBooking(false, context);
  await fireEvent.press(await screen.findByText('Confirm appointment'));
  await waitFor(() => expect(postJson).toHaveBeenCalledTimes(1));
  jest.mocked(getJson).mockResolvedValueOnce([]);
  const queryKey = ['appointments', 'provider', centerId, 'slots', timing.appointmentDate, serviceId];
  await act(async () => {
    await context.queryClient.refetchQueries({ queryKey });
    // Flush the query observer's scheduled update before inspecting the review.
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  expect(context.queryClient.getQueriesData({ queryKey })[0]?.[1]).toEqual([]);
  await waitFor(() => expect(screen.getByLabelText('Back')).toBeDisabled());
  expect(screen.queryByText('Select another time.')).toBeNull();
  expect(done).not.toHaveBeenCalled();
  complete(visit);
  await waitFor(() => expect(done).toHaveBeenCalledWith(timing.appointmentDate));
  expect(done).toHaveBeenCalledTimes(1);
  expect(postJson).toHaveBeenCalledTimes(1);
});

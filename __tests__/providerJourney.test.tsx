import * as clock from '@/hooks/useClock';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { StyleSheet } from 'react-native';
import { TAB_BAR_PILL_HEIGHT, TAB_BAR_WRAP_PAD } from '@/constants/layout';
import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { queryClient } from '@/core/query/queryClient';
import { clearStoredApiToken } from '@/core/storage/secureStorage';
import { today } from '@/features/appointments/components/VisitFacts';
import { installContractGateway } from '@/test-utils/contractGateway';
import { associationId, centerId, createBackend, credentials, patientId, serviceId, visitId } from '@/test-utils/providerBackend';
import { renderApp } from '@/test-utils/renderApp';

// The live provider journey through the real routes, hooks, services and API
// client: sign in with MFA, book, survive an expired token, confirm, complete
// and prescribe. The gateway checks every request against the published Swagger.

jest.setTimeout(30_000);

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

it('follows the Swagger contract from sign-in to prescription', async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  await AsyncStorage.clear();
  await clearStoredApiToken();
  await AsyncStorage.setItem('auth.installMarker', 'installed');
  await changeLanguage('en');
  const backend = createBackend();
  const gateway = installContractGateway(backend.respond);
  const sent = (route: string) => gateway.requests.filter(request => request.route === route);
  const root = '/provider/centers/' + centerId + '/appointments';

  try {
    // Sign in, with the second factor.
    const visitStart = new Date();
    visitStart.setHours(10, 0, 0, 0);
    jest.spyOn(clock, 'useClock').mockReturnValue(visitStart);
    const app = await renderApp('/login');
    await fireEvent.changeText(await screen.findByLabelText('Email address'), credentials.email);
    await fireEvent.changeText(screen.getByLabelText('Password'), credentials.password);
    await press('Sign in');
    await screen.findByText('Two-step verification');
    await fireEvent.changeText(screen.getByTestId('otp-input'), '123456');
    await press('Verify & Continue');
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
    expect(sent('POST /auth/login').map(request => request.body)).toEqual([
      credentials,
      { ...credentials, totpCode: '123456' },
    ]);
    expect((await screen.findAllByText('Test centre')).length).toBeGreaterThan(0);

    await press('Open menu');
    expect(await screen.findByRole('button', { name: 'Today', selected: true })).toBeOnTheScreen();
    expect(screen.getAllByText('Test centre').length).toBeGreaterThan(1);
    await press('Close');

    await press('Book visit');
    await screen.findByText('Who is this appointment for?');
    expect(app.getPathname()).toBe('/book-visit');
    expect(screen.queryByTestId('tab-appointments')).toBeNull();
    await press('Back');
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
    expect(sent('POST ' + root)).toHaveLength(0);

    // Book an overbooking slot for a known patient.
    await press('Book visit');
    expect(screen.queryByLabelText(/^Active center,/)).toBeNull();
    await fireEvent.press(await screen.findByText('Example Patient'));
    await fireEvent.press(await screen.findByText('Example service'));
    expect(screen.getByText('Choose a date and time')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByLabelText('10:00 · Overbooking'));
    await fireEvent.press(screen.getByLabelText('Payment timing, Not set'));
    await fireEvent.press(await screen.findByText('Before consultation'));
    await fireEvent.changeText(screen.getByLabelText('Notes for the centre (optional)'), ' Bring results ');
    // The token expires before the booking is sent: it is refreshed and replayed once.
    backend.expireToken();
    await press('Confirm appointment');
    expect(await screen.findByText('Appointment saved')).toBeOnTheScreen();
    const booking = {
      patientId,
      serviceId,
      consultationMode: 'f2f',
      appointmentDate: today(),
      startTime: '10:00',
      durationMinutes: 20,
      isOverbooked: true,
      amount: 5000,
      associationId,
      paymentTiming: 'pre',
      notes: 'Bring results',
    };
    expect(sent('POST ' + root).map(({ body, token }) => ({ body, token }))).toEqual([
      { body: booking, token: 'access-1' },
      { body: booking, token: 'access-2' },
    ]);
    expect(sent('POST /auth/refresh')).toHaveLength(1);

    // Confirm, complete and prescribe.
    await waitFor(() => expect(app.getPathname()).toBe('/appointments'));
    const fab = await screen.findByTestId('shell-floating-action');
    expect(fab).toHaveStyle({ position: 'absolute', alignItems: 'flex-end' });
    const bottom = StyleSheet.flatten(fab.props.style).bottom;
    expect(bottom).toBeGreaterThanOrEqual(TAB_BAR_PILL_HEIGHT + TAB_BAR_WRAP_PAD * 2);
    await fireEvent(fab, 'layout', { nativeEvent: { layout: { height: 64 } } });
    const body = screen.getByTestId('shell-scroll').props.contentContainerStyle;
    expect(StyleSheet.flatten(body).paddingBottom).toBeGreaterThanOrEqual(bottom + 64);
    expect(screen.getByRole('button', { name: 'Book an appointment' })).toBeOnTheScreen();
    await press(/Example Patient.*Needs approval/);
    await press('Confirm appointment');
    await press('Complete visit');
    await press('Complete visit');
    expect(await screen.findByText('Completed')).toBeOnTheScreen();
    expect(sent('PATCH ' + root + '/' + visitId).map(request => request.body)).toEqual([
      { status: 'confirmed' },
      { status: 'completed' },
    ]);
    await press('Write prescription');
    await fireEvent.changeText(await screen.findByLabelText('Medication 1'), 'Example medicine');
    await press('Review prescription');
    await press('Save');
    expect(await screen.findByText('Prescription saved')).toBeOnTheScreen();
    expect(sent('POST ' + root + '/' + visitId + '/prescription')[0]?.body.medications).toEqual([
      { name: 'Example medicine', dosage: null, frequency: null, duration: null, instructions: null },
    ]);

    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
    queryClient.clear();
    jest.restoreAllMocks();
  }
});

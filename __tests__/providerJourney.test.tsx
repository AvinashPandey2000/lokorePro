import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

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
    await screen.findByText('Step 1 / 3');
    expect(app.getPathname()).toBe('/book-visit');
    expect(screen.queryByTestId('tab-appointments')).toBeNull();
    await press('Cancel');
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
    expect(sent('POST ' + root)).toHaveLength(0);

    // Book an overbooking slot for a known patient.
    await press('Book visit');
    expect(screen.queryByLabelText(/^Active center,/)).toBeNull();
    await fireEvent.press(await screen.findByLabelText('Centre patients, Choose patient'));
    await fireEvent.press(await screen.findByText('Example Patient'));
    await fireEvent.press(await screen.findByLabelText('Service, Select'));
    await fireEvent.press(await screen.findByText('Example service'));
    expect(screen.getByText('Step 1 / 3')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('In person'));
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Step 2 / 3')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByLabelText('10:00 AM · Overbooking'));
    await fireEvent.press(screen.getByLabelText('Payment timing, Not set'));
    await fireEvent.press(await screen.findByText('Before consultation'));
    await fireEvent.changeText(screen.getByLabelText('Notes'), ' Bring results ');
    await press('Review appointment');
    // The token expires before the booking is sent: it is refreshed and replayed once.
    backend.expireToken();
    await press('Book appointment');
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
    await press(/Example Patient.*Needs approval/);
    await press('Confirm appointment');
    await press('Mark completed');
    await press('Mark completed');
    expect(await screen.findByText('Completed')).toBeOnTheScreen();
    expect(sent('PATCH ' + root + '/' + visitId).map(request => request.body)).toEqual([
      { status: 'confirmed' },
      { status: 'completed' },
    ]);
    await press('Write a prescription');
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

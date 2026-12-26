import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { queryClient } from '@/core/query/queryClient';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { today } from '@/features/appointments/components/VisitFacts';
import { installContractGateway } from '@/test-utils/contractGateway';
import { accountId, associationId, createBackend, serviceId } from '@/test-utils/providerBackend';
import { renderApp } from '@/test-utils/renderApp';

// The live schedule screens and sign-out, through the real routes and API client.
// The gateway checks every request against the published Swagger.

jest.setTimeout(30_000);

// Exercise the Android pressable tab bar through the complete route flow.
beforeEach(() => { jest.replaceProperty(Platform, 'OS', 'android'); });
afterEach(() => jest.restoreAllMocks());

const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }));

it('manages hours, absences and services, then revokes the session', async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  await AsyncStorage.clear();
  await setStoredApiToken('access-1', accountId, 'refresh-1');
  await changeLanguage('en');
  const gateway = installContractGateway(createBackend().respond);
  const sent = (route: string) => gateway.requests.filter(request => request.route === route);
  const association = '/providers/associations/' + associationId;

  try {
    // Weekly hours, absences and services.
    const schedule = await renderApp('/schedule');
    await waitFor(() => expect(schedule.getPathname()).toBe('/schedule'));
    await press('Add weekly hours');
    await press('Save');
    expect(await screen.findByText('Monday')).toBeOnTheScreen();
    expect(sent('POST ' + association + '/availability')[0]?.body).toEqual({
      accountId,
      siteId: null,
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '12:00',
      effectiveFrom: today(),
      modes: ['f2f'],
    });
    await press('Delete · Monday · 8:00 AM – 12:00 PM');
    await press('Confirm delete');
    expect(await screen.findByText('No weekly hours')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Absences' }));
    await press('Add absence');
    await press('Save');
    expect(await screen.findByText('All day')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Services' }));
    await fireEvent.press(await screen.findByRole('checkbox', { name: /Example service/ }));
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Example service/ })).toBeChecked());
    expect(sent('POST ' + association + '/services')[0]?.body).toEqual({
      accountId,
      siteId: null,
      serviceIds: [serviceId],
    });

    // Sign out revokes the server session.
    await fireEvent.press(screen.getByTestId('tab-more'));
    await press('Sign out');
    // The intro was never completed on this install, so that is the signed-out entry.
    await waitFor(() => expect(schedule.getPathname()).toBe('/welcome'));
    await waitFor(() => expect(sent('POST /auth/logout')).toHaveLength(1));
    expect(sent('POST /auth/logout')[0]).toMatchObject({ body: { refreshToken: 'refresh-1' }, token: 'access-1' });

    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
    queryClient.clear();
    jest.restoreAllMocks();
  }
});

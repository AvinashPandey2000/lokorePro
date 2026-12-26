import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';

import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { queryClient } from '@/core/query/queryClient';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { installContractGateway } from '@/test-utils/contractGateway';
import { accountId, createBackend } from '@/test-utils/providerBackend';
import { renderApp } from '@/test-utils/renderApp';

beforeEach(async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  await AsyncStorage.clear();
  await setStoredApiToken('access-1', accountId, 'refresh-1');
  await changeLanguage('en');
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

it.each([
  ['Test Doctor', '/profile', 'Contact'],
  ['Earnings', '/earnings', 'Earnings unavailable in the app'],
  ['My Centers', '/centers', 'Center information'],
  ['Settings', '/settings', 'Calendar & bookings'],
  ['Prescriptions', '/prescriptions', 'Completed visits (1)'],
  ['Notifications', '/notifications', 'No notifications yet'],
  ['Invitations', '/invitations', 'Open an invitation'],
])('opens %s from the live More menu', async (label, route, content) => {
  const gateway = installContractGateway(createBackend().respond);
  try {
    const app = await renderApp('/more');
    await screen.findByText('Test Doctor');
    expect(screen.queryByText('My professional profile')).toBeNull();
    await fireEvent.press(screen.getByText(label));
    await waitFor(() => expect(app.getPathname()).toBe(route));
    expect(await screen.findByText(content)).toBeOnTheScreen();
    if (route === '/earnings') {
      expect(screen.queryByText('Recent consultations')).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
      await waitFor(() => expect(app.getPathname()).toBe('/more'));
      await fireEvent.press(await screen.findByText('Earnings'));
      await screen.findByText(content);
      await fireEvent.press(screen.getByText('My Centers'));
      await waitFor(() => expect(app.getPathname()).toBe('/centers'));
    }
    if (route === '/invitations') {
      const input = screen.getByLabelText('Invitation ID');
      await fireEvent.changeText(input, 'wrong');
      expect(screen.getByText('Check the invitation ID.')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Open invitation' })).toBeDisabled();
      await fireEvent.changeText(input, accountId);
      expect(screen.getByRole('button', { name: 'Open invitation' })).toBeEnabled();
    }
  } finally {
    gateway.restore();
  }
});

it.each([
  [320, 568],
  [1024, 768],
])('retains language controls and earlier screens at %i pt', async (width, height) => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height, scale: 2, fontScale: 1.35 });
  const gateway = installContractGateway(createBackend().respond);
  try {
    const app = await renderApp('/more');
    await screen.findByText('Test Doctor');
    await fireEvent.press(screen.getByRole('radio', { name: 'Français' }));
    await screen.findByText('Mes centres');
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    expect(screen.queryByText('Feed (legacy)')).toBeNull();
    await fireEvent.press(await screen.findByText('Earlier screens'));
    await fireEvent.press(screen.getByText('Feed (legacy)'));
    await waitFor(() => expect(app.getPathname()).toBe('/legacy/feed'));
  } finally {
    gateway.restore();
  }
});

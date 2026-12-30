import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { router } from 'expo-router';

import { env } from '@/core/config/env';
import { changeLanguage } from '@/core/i18n';
import { queryClient } from '@/core/query/queryClient';
import { clearStoredApiToken, getStoredSession } from '@/core/storage/secureStorage';
import { installContractGateway } from '@/test-utils/contractGateway';
import { accountId, createBackend } from '@/test-utils/providerBackend';
import { renderApp } from '@/test-utils/renderApp';

it('signs in from keyboard Done with the final autofilled password and a plus-addressed email', async () => {
  jest.replaceProperty(env, 'authMode', 'live');
  await AsyncStorage.clear();
  await clearStoredApiToken();
  await AsyncStorage.setItem('auth.installMarker', 'installed');
  await changeLanguage('en');
  const backend = createBackend();
  const email = 'example+doctor_1@example.test';
  const password = 'Example@12345';
  const gateway = installContractGateway(request => {
    if (request.route !== 'POST /auth/login') return backend.respond(request);
    if (request.body.email !== email || request.body.password !== password) {
      return { status: 401, errorCode: 'INVALID_CREDENTIALS' };
    }
    return {
      body: {
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        account: { id: accountId, email, roles: ['HEALTHCARE_PROFESSIONAL'] },
      },
    };
  });
  try {
    const app = await renderApp('/login');
    await fireEvent.changeText(await screen.findByLabelText('Email address'), '  ' + email + ' ');
    const field = screen.getByLabelText('Password');
    await fireEvent.changeText(field, password.slice(0, -1));
    await fireEvent(field, 'submitEditing', { nativeEvent: { text: password } });
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
    expect((await getStoredSession())?.accountId).toBe(accountId);
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
    expect(gateway.requests.filter(request => request.route === 'POST /auth/login')).toHaveLength(1);
    expect((await screen.findAllByText('Test centre')).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Needs approval: 1' }));
    expect(await screen.findByLabelText('Status, Needs approval')).toBeOnTheScreen();
    await waitFor(() => expect(gateway.requests.some(request =>
      request.route.endsWith('/appointments') && request.params.status === 'to_approve',
    )).toBe(true));
    await act(async () => { router.navigate('/dashboard'); });
    await fireEvent.press(await screen.findByRole('button', { name: 'Appointments: 1' }));
    expect(await screen.findByLabelText('Status, All statuses')).toBeOnTheScreen();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(2);
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    expect(gateway.violations).toEqual([]);
  } finally {
    gateway.restore();
    queryClient.clear();
    await clearStoredApiToken();
    jest.restoreAllMocks();
  }
});

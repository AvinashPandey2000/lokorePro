import { render, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { registerPushToken } from '@/features/auth/api/authService';

import { NotificationsBridge } from '../NotificationsBridge';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/features/auth/api/authService', () => ({ registerPushToken: jest.fn() }));

const mockRemove = jest.fn();
const mockResponse = {
  notification: { request: { identifier: 'fixture', content: { data: { target: 'Notifications' } } } },
};

jest.mock('expo-notifications', () => ({
  PermissionStatus: { GRANTED: 'granted' },
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: 'test-device' })),
  registerTaskAsync: jest.fn(),
  getLastNotificationResponse: jest.fn(() => mockResponse),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn((listener: (response: typeof mockResponse) => void) => {
    listener(mockResponse);
    return { remove: mockRemove };
  }),
}));

it('consumes the cold-start tap once, registers a granted device and unsubscribes', async () => {
  const view = await render(<NotificationsBridge />);
  await waitFor(() => expect(registerPushToken).toHaveBeenCalledWith('test-device'));
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/notifications');
  expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  await view.unmount();
  expect(mockRemove).toHaveBeenCalledTimes(1);
});

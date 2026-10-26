import * as Notifications from 'expo-notifications';

import { getDevicePushToken, getPushPermission, requestPushPermission } from '../notifications';

describe('push notifications service', () => {
  it('reports permission state without prompting', async () => {
    expect(await getPushPermission()).toEqual({ status: 'undetermined', canAskAgain: true });
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('maps the prompt result', async () => {
    expect(await requestPushPermission()).toEqual({ status: 'granted', canAskAgain: true });
  });

  it('returns the native device token, or null when unavailable', async () => {
    expect(await getDevicePushToken()).toBe('device-token');
    jest.mocked(Notifications.getDevicePushTokenAsync).mockRejectedValueOnce(new Error('no play services'));
    expect(await getDevicePushToken()).toBeNull();
  });

  it('fails soft when the permission API throws', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockRejectedValueOnce(new Error('boom'));
    expect(await getPushPermission()).toEqual({ status: 'undetermined', canAskAgain: false });
  });
});

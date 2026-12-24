import { renderHook } from '@testing-library/react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { Platform } from 'react-native';

import { useScreenPrivacy } from '../useScreenPrivacy';

describe('signed-in screen privacy', () => {
  const os = Platform.OS;
  afterEach(() => {
    Platform.OS = os;
    jest.clearAllMocks();
  });

  it.each(['ios', 'android'] as const)('protects the %s session until unmount', async platform => {
    Platform.OS = platform;
    const hook = await renderHook(useScreenPrivacy);
    expect(ScreenCapture.usePreventScreenCapture).toHaveBeenCalledWith('doctor-session');
    expect(ScreenCapture.enableAppSwitcherProtectionAsync).toHaveBeenCalledTimes(platform === 'ios' ? 1 : 0);
    await hook.unmount();
    expect(ScreenCapture.disableAppSwitcherProtectionAsync).toHaveBeenCalledTimes(platform === 'ios' ? 1 : 0);
  });

  it('handles unavailable iOS overlays without rejecting outside the effect', async () => {
    Platform.OS = 'ios';
    jest.mocked(ScreenCapture.enableAppSwitcherProtectionAsync).mockRejectedValueOnce(new Error());
    jest.mocked(ScreenCapture.disableAppSwitcherProtectionAsync).mockRejectedValueOnce(new Error());
    const hook = await renderHook(useScreenPrivacy);
    await hook.unmount();
    expect(ScreenCapture.disableAppSwitcherProtectionAsync).toHaveBeenCalled();
  });
});

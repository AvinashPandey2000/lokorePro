import * as ScreenCapture from 'expo-screen-capture';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { logger } from '@/core/logging/logger';

/** One owner for the entire signed-in navigation tree, including its modals. */
export function useScreenPrivacy(): void {
  ScreenCapture.usePreventScreenCapture('doctor-session');
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    void ScreenCapture.enableAppSwitcherProtectionAsync(1).catch(() => {
      logger.warn('App switcher protection unavailable');
    });
    return () => {
      void ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => {
        logger.warn('Could not remove app switcher protection');
      });
    };
  }, []);
}

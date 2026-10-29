import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * iOS "Reduce Transparency". Glass surfaces switch to opaque fills while it is
 * on. Android has no equivalent setting, so it is always false there.
 */
export const useReduceTransparency = (): boolean => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (!cancelled) setEnabled(value);
      })
      .catch(() => {
        // Unsupported platform: keep the default.
      });
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setEnabled);
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  return enabled;
};

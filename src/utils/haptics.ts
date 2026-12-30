import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

async function play(effect: () => Promise<void>): Promise<void> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    await effect();
  } catch {
    // Tactile feedback is optional. Hardware failures must never interrupt an action.
    return;
  }
}

export const hapticLight = (): Promise<void> =>
  play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const hapticMedium = (): Promise<void> =>
  play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const hapticSuccess = (): Promise<void> =>
  play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const hapticWarning = (): Promise<void> =>
  play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
export const hapticError = (): Promise<void> =>
  play(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
export const hapticSelection = (): Promise<void> => play(() => Haptics.selectionAsync());

export const haptics = {
  light: hapticLight,
  medium: hapticMedium,
  success: hapticSuccess,
  warning: hapticWarning,
  error: hapticError,
  selection: hapticSelection,
};

export type HapticType = keyof typeof haptics;

/** Attach only to user-initiated writes, never to background query observers. */
export function saveFeedback(afterSuccess?: () => void) {
  return {
    onSuccess: () => {
      void hapticSuccess();
      afterSuccess?.();
    },
    onError: () => {
      void hapticError();
    },
  };
}

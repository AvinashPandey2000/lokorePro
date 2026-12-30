import type { PressableProps } from 'react-native';

import { motion } from '@/theme';
import { haptics, type HapticType } from '@/utils/haptics';

import { PressableScale } from './PressableScale';

export interface TactilePressableProps extends PressableProps {
  hapticType?: HapticType;
  scaleTo?: number;
}

/** Use the shared animated Pressable so there is only one touch target and spring. */
export function TactilePressable({
  scaleTo = motion.pressScale.tactile,
  hapticType,
  onPress,
  ...props
}: TactilePressableProps) {
  return (
    <PressableScale
      {...props}
      scaleTo={scaleTo}
      onPress={onPress && hapticType ? event => {
        void haptics[hapticType]();
        onPress(event);
      } : onPress}
    />
  );
}

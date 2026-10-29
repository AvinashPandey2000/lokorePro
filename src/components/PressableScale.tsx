import { useState } from 'react';
import { Pressable } from 'react-native';
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import type { AnimatedProps } from 'react-native-reanimated';

import { motion } from '@/theme';

// The one press-feedback primitive: a short spring scale on the UI thread
// (Reanimated), so Button, Card, Chip and IconButton all respond the same way.
// Under Reduce Motion the scale is skipped and callers keep their opacity cue.

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressScale = keyof typeof motion.pressScale;

type LayoutAnimationProps = Pick<AnimatedProps<PressableProps>, 'entering' | 'exiting' | 'layout'>;

export interface PressableScaleProps extends Omit<PressableProps, 'style'>, LayoutAnimationProps {
  /** Which press depth to use; bigger surfaces move less. */
  scale?: PressScale;
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
}

export function PressableScale({
  scale = 'button',
  style,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...props
}: PressableScaleProps) {
  const reducedMotion = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const value = useSharedValue(1);
  const target = motion.pressScale[scale];

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: value.get() }] }));

  const handlePressIn = (event: GestureResponderEvent) => {
    setPressed(true);
    if (!reducedMotion) value.set(withSpring(target, motion.spring.press));
    onPressIn?.(event);
  };
  const handlePressOut = (event: GestureResponderEvent) => {
    setPressed(false);
    if (!reducedMotion) value.set(withSpring(1, motion.spring.press));
    onPressOut?.(event);
  };

  const resolved = typeof style === 'function' ? style({ pressed }) : style;

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolved, animated]}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

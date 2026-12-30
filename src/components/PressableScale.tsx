import { useState } from 'react';
import { Pressable } from 'react-native';
import type { GestureResponderEvent, PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import type { AnimatedProps } from 'react-native-reanimated';

import { motion } from '@/theme';

// The one press-feedback primitive: a short spring scale on the UI thread
// (Reanimated), so Button, Card, Chip and IconButton all respond the same way.
// Under Reduce Motion the scale is skipped and callers keep their opacity cue.

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressScale = keyof typeof motion.pressScale;

type LayoutAnimationProps = Pick<AnimatedProps<PressableProps>, 'entering' | 'exiting' | 'layout'>;

export interface PressableScaleProps extends PressableProps, LayoutAnimationProps {
  /** Which press depth to use; bigger surfaces move less. */
  scale?: PressScale;
  scaleTo?: number;
}

export function PressableScale({
  scale = 'button',
  scaleTo,
  style,
  onHoverIn,
  onHoverOut,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...props
}: PressableScaleProps) {
  const reducedMotion = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const value = useSharedValue(1);
  const target = scaleTo ?? motion.pressScale[scale];
  const spring = scaleTo === undefined ? motion.spring.press : motion.spring.tactile;

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: value.get() }] }));

  const handlePressIn = (event: GestureResponderEvent) => {
    if (typeof style === 'function') setPressed(true);
    if (!reducedMotion) value.set(withSpring(target, spring));
    onPressIn?.(event);
  };
  const handlePressOut = (event: GestureResponderEvent) => {
    if (typeof style === 'function') setPressed(false);
    if (!reducedMotion) value.set(withSpring(1, spring));
    onPressOut?.(event);
  };

  const resolved = typeof style === 'function' ? style({ pressed, hovered }) : style;

  return (
    <AnimatedPressable
      disabled={disabled}
      onHoverIn={event => {
        if (typeof style === 'function') setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={event => {
        if (typeof style === 'function') setHovered(false);
        onHoverOut?.(event);
      }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolved, animated]}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}

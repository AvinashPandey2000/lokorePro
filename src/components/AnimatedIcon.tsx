import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme';

import { Icon } from './Icon';
import type { IconProps } from './Icon';

// UseAnimations-style micro-interactions (useanimations.com) recreated with
// Reanimated on the app's own MaterialCommunityIcons glyphs. The original
// assets are web-only SVG players, and mixing their stroke style with this
// icon family would break visual consistency (DESIGN_RULES §1), so the motion
// is reproduced rather than the artwork imported.
//
// Every effect is UI-thread only, plays when `trigger` turns truthy (and on
// mount only with `playOnMount`), and is skipped under Reduce Motion.

export type IconAnimation =
  /** Overshooting scale — selection, check, favourite. */
  | 'pop'
  /** Bell-style swing about the top — new notifications. */
  | 'ring'
  /** Horizontal shake — error, rejected input. */
  | 'shake'
  /** Small hop — empty states, gentle attention. */
  | 'bounce'
  /** Continuous rotation while `active` — refresh, sync. */
  | 'spin';

export interface AnimatedIconProps extends IconProps {
  animation: IconAnimation;
  /**
   * Replays the animation each time it changes to a truthy value after mount
   * (a count going up, `selected` becoming true). Falsy values never play, so
   * `trigger={checked}` pops on check but not on uncheck.
   */
  trigger?: unknown;
  playOnMount?: boolean;
  /** For `spin`: rotates while true. */
  active?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

const SPIN_MS = 900;
const SWING_DEG = 14;
const SHAKE_PX = 4;
const HOP_PX = 4;

export function AnimatedIcon({
  animation,
  trigger,
  playOnMount = false,
  active = false,
  containerStyle,
  ...icon
}: AnimatedIconProps) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const shift = useSharedValue(0);
  const hop = useSharedValue(0);
  const mounted = useRef(false);

  useEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    if (reducedMotion || animation === 'spin' || (first && !playOnMount) || (!first && !trigger)) return;
    const { fast } = motion.duration;
    const step = (to: number) => withTiming(to, { duration: fast / 2, easing: Easing.out(Easing.quad) });
    switch (animation) {
      case 'pop':
        scale.set(withSequence(withTiming(0.7, { duration: fast / 2 }), withSpring(1, motion.spring.pop)));
        break;
      case 'ring':
        rotate.set(withSequence(step(SWING_DEG), step(-SWING_DEG), step(SWING_DEG / 2), step(-SWING_DEG / 2), step(0)));
        break;
      case 'shake':
        shift.set(withSequence(step(SHAKE_PX), step(-SHAKE_PX), step(SHAKE_PX / 2), step(-SHAKE_PX / 2), step(0)));
        break;
      case 'bounce':
        hop.set(withSequence(withTiming(-HOP_PX, { duration: fast }), withSpring(0, motion.spring.pop)));
        break;
    }
    // `trigger` is the replay signal; the other inputs are stable per instance.
  }, [trigger, animation, playOnMount, reducedMotion, scale, rotate, shift, hop]);

  useEffect(() => {
    if (animation !== 'spin') return;
    if (active && !reducedMotion) {
      rotate.set(0);
      rotate.set(withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1, false));
    } else {
      cancelAnimation(rotate);
      rotate.set(reducedMotion ? 0 : withTiming(0, { duration: motion.duration.fast }));
    }
  }, [animation, active, reducedMotion, rotate]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: shift.get() },
      { translateY: hop.get() },
      { rotate: `${rotate.get()}deg` },
      { scale: scale.get() },
    ],
  }));

  // Ring swings from the bell's crown rather than its centre.
  const origin = animation === 'ring' ? { transformOrigin: 'top' as const } : null;

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[origin, containerStyle, style]}
    >
      <Icon {...icon} />
    </Animated.View>
  );
}

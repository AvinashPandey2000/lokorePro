import { useEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { TAB_MOTION } from '@/constants/tabMotion';
import { spacing } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

interface LiquidTabOptions {
  selectedIndex: number;
  count: number;
  /** Returns false when the navigator prevents the tabPress event. */
  onSelect: (index: number) => boolean;
}

/**
 * One glass lens follows the finger; the lag between its leading and trailing
 * edges (two springs) makes it stretch as it moves. Dragging across the bar
 * selects a tab; releasing off the bar cancels. Respects Reduce Motion.
 */
export const useLiquidTab = ({ selectedIndex, count, onSelect }: LiquidTabOptions) => {
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const reducedMotion = useReducedMotion();
  const leading = useSharedValue(0);
  const trailing = useSharedValue(0);
  const touch = useSharedValue(0);
  // Shared values rather than refs: the gesture callbacks read them, and the
  // `.get()/.set()` API keeps this hook compatible with the React Compiler.
  const dragging = useSharedValue(false);
  const itemWidth = count > 0 ? layout.width / count : 0;

  // Route changes and rotation are authoritative: a cancelled or prevented
  // interaction must never leave the lens on a different tab than the screen.
  useEffect(() => {
    dragging.set(false);
    const center = (selectedIndex + 0.5) * itemWidth;
    leading.set(reducedMotion ? center : withSpring(center, TAB_MOTION.leadingSpring));
    trailing.set(reducedMotion ? center : withSpring(center, TAB_MOTION.trailingSpring));
    touch.set(0);
  }, [itemWidth, selectedIndex, reducedMotion, leading, trailing, touch, dragging]);

  const settle = (index: number) => {
    'worklet';
    const center = (index + 0.5) * itemWidth;
    leading.set(reducedMotion ? center : withSpring(center, TAB_MOTION.leadingSpring));
    trailing.set(reducedMotion ? center : withSpring(center, TAB_MOTION.trailingSpring));
    touch.set(reducedMotion ? 0 : withSpring(0, TAB_MOTION.touchSpring));
  };

  const select = (index: number, fromDrag = false) => {
    const accepted = onSelect(index);
    if (accepted && index !== selectedIndex) void hapticSelection();
    if (!fromDrag || !accepted) settle(accepted ? index : selectedIndex);
  };

  const follow = (x: number) => {
    'worklet';
    const center = Math.max(itemWidth / 2, Math.min(layout.width - itemWidth / 2, x));
    leading.set(center);
    trailing.set(reducedMotion ? center : withSpring(center, TAB_MOTION.trailingSpring));
    touch.set(reducedMotion ? 0 : withSpring(1, TAB_MOTION.touchSpring));
  };

  const pan = Gesture.Pan()
    .withTestId('liquid-tab-drag')
    .enabled(itemWidth > 0)
    .maxPointers(1)
    .activeOffsetX([-spacing.sm, spacing.sm])
    .failOffsetY([-spacing.lg, spacing.lg])
    // Track the finger on the UI thread. Only a committed release needs JS.
    .onStart((event) => {
      'worklet';
      dragging.set(true);
      follow(event.x);
    })
    .onUpdate((event) => {
      'worklet';
      follow(event.x);
    })
    .onEnd((event, success) => {
      'worklet';
      if (!dragging.get() || !success || event.y < -spacing.sm || event.y > layout.height + spacing.sm) return;
      const index = Math.max(0, Math.min(count - 1, Math.floor(event.x / itemWidth)));
      dragging.set(false);
      settle(index);
      runOnJS(select)(index, true);
    })
    .onFinalize(() => {
      'worklet';
      if (dragging.get()) {
        dragging.set(false);
        settle(selectedIndex);
      }
    });

  const bubbleStyle = useAnimatedStyle(() => {
    const base = Math.min(itemWidth, TAB_MOTION.chipWidth);
    const stretch = reducedMotion
      ? 0
      : Math.min(Math.abs(leading.get() - trailing.get()), itemWidth * TAB_MOTION.maxStretch);
    const width = Math.min(layout.width, base + stretch + base * touch.get() * TAB_MOTION.pressStretch);
    const center = (leading.get() + trailing.get()) / 2;
    return {
      width,
      transform: [
        { translateX: Math.max(0, Math.min(layout.width - width, center - width / 2)) },
        { scaleY: 1 - touch.get() * TAB_MOTION.pressSquash },
      ],
    };
  });

  return {
    pan,
    bubbleStyle,
    onLayout: (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setLayout({ width, height });
    },
    onPressIn: () => {
      touch.set(reducedMotion ? 0 : withSpring(1, TAB_MOTION.touchSpring));
    },
    onPressOut: () => {
      if (!dragging.get()) touch.set(reducedMotion ? 0 : withSpring(0, TAB_MOTION.touchSpring));
    },
    onPress: (index: number) => {
      if (!dragging.get()) select(index);
    },
    ready: itemWidth > 0,
  };
};

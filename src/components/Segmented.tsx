import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export interface SegmentedOption<K extends string> {
  key: K;
  label: string;
  /** Shown in large and stacked tabs. */
  icon?: IconName;
}

export interface SegmentedProps<K extends string> {
  options: readonly SegmentedOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Responsive tabs stack icons above labels when space is tight. Small toggles use text only. */
  size?: 'lg' | 'sm' | 'responsive';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  label: { flexShrink: 1 },
  track: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  stacked: { flexDirection: 'column', gap: theme.spacing.xs, paddingHorizontal: theme.spacing.xs, paddingVertical: theme.spacing.sm },
  active: { backgroundColor: theme.colors.card, ...theme.shadow.raised },
  // The selected surface slides between items instead of jumping.
  thumb: {
    position: 'absolute',
    top: theme.spacing.xs,
    bottom: theme.spacing.xs,
    left: theme.spacing.xs,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.card,
    ...theme.shadow.raised,
  },
}));

/** Pill-track segmented control. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  size = 'lg',
  accessibilityLabel,
  style,
}: SegmentedProps<K>) {
  const styles = useStyles();
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const lg = size !== 'sm';
  const [trackWidth, setTrackWidth] = useState(0);
  const selected = Math.max(0, options.findIndex((option) => option.key === value));
  const itemWidth = options.length > 0 ? Math.max(0, trackWidth - theme.spacing.xs * 2) / options.length : 0;
  const stacked = size === 'responsive' && itemWidth < 144;
  const offset = useSharedValue(0);

  useEffect(() => {
    const target = selected * itemWidth;
    offset.set(reducedMotion ? target : withSpring(target, theme.motion.spring.settle));
  }, [selected, itemWidth, reducedMotion, offset, theme.motion.spring.settle]);

  const thumbStyle = useAnimatedStyle(() => ({ width: itemWidth, transform: [{ translateX: offset.get() }] }));
  const measured = itemWidth > 0;

  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)}
    >
      {measured ? <Animated.View pointerEvents="none" style={[styles.thumb, thumbStyle]} /> : null}
      {options.map((option) => {
        const active = option.key === value;
        const color = active ? 'primary' : 'textBody';
        return (
          <Pressable
            key={option.key}
            onPress={() => {
              if (!active) void hapticSelection();
              onChange(option.key);
            }}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            hitSlop={2}
            style={[styles.item, stacked && styles.stacked, active && !measured && styles.active]}
          >
            {lg && option.icon ? <Icon name={option.icon} size={size === 'responsive' ? theme.iconSize.md : 18} color={color} /> : null}
            <ThemedText variant={stacked ? 'subtext' : 'body'} weight="semibold" color={color} style={styles.label} align="center">
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

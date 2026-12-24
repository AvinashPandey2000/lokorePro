import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export interface SegmentedOption<K extends string> {
  key: K;
  label: string;
  /** Rendered only at size "lg". */
  icon?: IconName;
}

export interface SegmentedProps<K extends string> {
  options: readonly SegmentedOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** lg: role tabs on a tinted track. sm: method toggle on a bordered track. */
  size?: 'lg' | 'sm';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  trackLg: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
  },
  trackSm: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
  },
  item: {
    flex: 1,
    // 40 + the track's 4pt padding; hitSlop brings the touch target to 44.
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
  },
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
  const lg = size === 'lg';
  const [trackWidth, setTrackWidth] = useState(0);
  const selected = Math.max(0, options.findIndex((option) => option.key === value));
  const itemWidth = options.length > 0 ? Math.max(0, trackWidth - theme.spacing.xs * 2) / options.length : 0;
  const offset = useSharedValue(0);

  useEffect(() => {
    const target = selected * itemWidth;
    offset.set(reducedMotion ? target : withSpring(target, theme.motion.spring.settle));
  }, [selected, itemWidth, reducedMotion, offset, theme.motion.spring.settle]);

  const thumbStyle = useAnimatedStyle(() => ({ width: itemWidth, transform: [{ translateX: offset.get() }] }));
  const measured = itemWidth > 0;

  return (
    <View
      style={[lg ? styles.trackLg : styles.trackSm, style]}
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
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            hitSlop={2}
            style={[styles.item, active && !measured && styles.active]}
          >
            {lg && option.icon ? <Icon name={option.icon} size={18} color={color} /> : null}
            <ThemedText weight="semibold" color={color} numberOfLines={1} align="center">
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

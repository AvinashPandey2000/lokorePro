import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

import { ThemedText } from './ThemedText';

export interface SubTab<K extends string> {
  key: K;
  label: string;
  count?: number;
}

export interface SubTabsProps<K extends string> {
  tabs: readonly SubTab<K>[];
  value: K;
  onChange: (key: K) => void;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  // A horizontal ScrollView stretches to fill a column parent's cross-axis;
  // flexGrow 0 pins it to its content height.
  scroll: { flexGrow: 0, flexShrink: 0 },
  content: { paddingVertical: theme.spacing.sm },
  group: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.lg,
    minHeight: theme.control.iconButton,
  },
  divider: { borderLeftWidth: 1, borderLeftColor: theme.colors.border },
  active: { backgroundColor: theme.colors.primary },
  indicator: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: theme.colors.primary },
  count: {
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceMuted,
  },
  countActive: { backgroundColor: theme.colors.onBrandSurfaceSelected },
}));

interface TabBox {
  x: number;
  width: number;
}

/**
 * The segmented row under a header (Day / Week / List, …). Tabs have their
 * own widths, so each is measured and the filled indicator springs to the
 * selected one (instant under Reduce Motion).
 */
export function SubTabs<K extends string>({ tabs, value, onChange, style }: SubTabsProps<K>) {
  const styles = useStyles();
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const [boxes, setBoxes] = useState<Partial<Record<string, TabBox>>>({});
  const box = boxes[value];
  const left = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    if (!box) return;
    const spring = theme.motion.spring.settle;
    left.set(reducedMotion ? box.x : withSpring(box.x, spring));
    width.set(reducedMotion ? box.width : withSpring(box.width, spring));
  }, [box, reducedMotion, left, width, theme.motion.spring.settle]);

  const indicatorStyle = useAnimatedStyle(() => ({ width: width.get(), transform: [{ translateX: left.get() }] }));
  const measured = box !== undefined;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={[styles.content, style]}
      accessibilityRole="tablist"
    >
      <View style={styles.group}>
        {measured ? <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} /> : null}
        {tabs.map((tab, index) => {
          const active = tab.key === value;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (!active) void hapticSelection();
                onChange(tab.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onLayout={(event) => {
                const { x, width: w } = event.nativeEvent.layout;
                setBoxes((current) => (current[tab.key]?.x === x && current[tab.key]?.width === w ? current : { ...current, [tab.key]: { x, width: w } }));
              }}
              style={[styles.tab, index > 0 && styles.divider, active && !measured && styles.active]}
            >
              <ThemedText variant="label" weight="semibold" color={active ? 'primaryText' : 'textBody'}>
                {tab.label}
              </ThemedText>
              {tab.count !== undefined ? (
                <View style={[styles.count, active && styles.countActive]}>
                  <ThemedText variant="caption" weight="semibold" color={active ? 'primaryText' : 'textBody'}>
                    {tab.count}
                  </ThemedText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

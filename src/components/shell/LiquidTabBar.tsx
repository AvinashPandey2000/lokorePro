import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_PILL_HEIGHT, TAB_BAR_WRAP_PAD, TABLET_CONTENT_MAX } from '@/constants/layout';
import { useIsTablet } from '@/hooks/useIsTablet';
import { useLiquidTab } from '@/hooks/useLiquidTab';
import { makeStyles, useTheme } from '@/theme';

import { Icon } from '../Icon';
import type { IconName } from '../Icon';
import { ThemedText } from '../ThemedText';

// Floating pill tab bar; content scrolls behind it. iOS 26+ renders native
// Liquid Glass (expo-glass-effect); elsewhere a blur (expo-blur) with a frosted
// fill. The active "bubble" follows the finger (see useLiquidTab).

export const TAB_ICONS: Record<string, IconName> = {
  dashboard: 'home',
  appointments: 'calendar',
  schedule: 'clock',
  patients: 'users',
  more: 'moreGrid',
};

/** Vertical space tab screens reserve so their last row clears the pill. */
export const useTabBarClearance = (): number => {
  const insets = useSafeAreaInsets();
  return TAB_BAR_PILL_HEIGHT + TAB_BAR_WRAP_PAD * 2 + insets.bottom;
};

const useStyles = makeStyles((theme) => ({
  band: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  wrap: { paddingHorizontal: theme.spacing.md, paddingTop: TAB_BAR_WRAP_PAD, paddingBottom: theme.spacing.xs },
  // The glass clips to the pill, so the shadow lives on this wrapper.
  pillShadow: { borderRadius: theme.radius.pill, ...theme.shadow.floating },
  pillTablet: { width: '100%', maxWidth: TABLET_CONTENT_MAX, alignSelf: 'center' },
  pill: {
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.glassBorder,
    minHeight: TAB_BAR_PILL_HEIGHT,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    overflow: 'hidden',
  },
  frost: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.card, opacity: 0.72 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  bubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glassActive,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.glassBorder,
  },
  item: { flex: 1, minWidth: 0, minHeight: theme.control.iconButton, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 10, lineHeight: 14 },
}));

function Glass({ children, style }: { children: ReactNode; style: object }) {
  const theme = useTheme();
  const styles = useStyles();
  if (isLiquidGlassAvailable()) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme={theme.dark ? 'dark' : 'light'} style={style}>
        {children}
      </GlassView>
    );
  }
  return (
    <BlurView intensity={40} tint={theme.dark ? 'dark' : 'light'} style={style}>
      <View pointerEvents="none" style={styles.frost} />
      {children}
    </BlurView>
  );
}

export function LiquidTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const styles = useStyles();
  const isTablet = useIsTablet();
  const insets = useSafeAreaInsets();

  const onSelect = (index: number): boolean => {
    const route = state.routes[index];
    if (!route) return false;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return false;
    if (state.index !== index) navigation.navigate(route.name, route.params);
    return true;
  };

  const liquid = useLiquidTab({ selectedIndex: state.index, count: state.routes.length, onSelect });

  return (
    <View pointerEvents="box-none" style={[styles.band, { paddingBottom: insets.bottom }]}>
      <View pointerEvents="box-none" style={styles.wrap}>
        <View style={[styles.pillShadow, isTablet && styles.pillTablet]}>
          <Glass style={styles.pill}>
            <GestureDetector gesture={liquid.pan}>
              <View collapsable={false} style={styles.row} onLayout={liquid.onLayout} accessibilityRole="tablist">
                {liquid.ready ? <Animated.View pointerEvents="none" style={[styles.bubble, liquid.bubbleStyle]} /> : null}
                {state.routes.map((route, index) => {
                  const options = descriptors[route.key]?.options;
                  const label = typeof options?.tabBarLabel === 'string' ? options.tabBarLabel : options?.title ?? route.name;
                  const focused = state.index === index;
                  const icon = TAB_ICONS[route.name] ?? 'grid';
                  const color = focused ? 'primary' : 'textMuted';
                  return (
                    <Pressable
                      key={route.key}
                      onPress={() => liquid.onPress(index)}
                      onPressIn={liquid.onPressIn}
                      onPressOut={liquid.onPressOut}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: focused }}
                      accessibilityLabel={label}
                      testID={`tab-${route.name}`}
                      style={styles.item}
                    >
                      <Icon name={icon} filled={focused} size={24} color={color} />
                      <ThemedText
                        variant="label"
                        color={color}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={1.3}
                        importantForAccessibility="no"
                        style={styles.label}
                      >
                        {label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </GestureDetector>
          </Glass>
        </View>
      </View>
    </View>
  );
}

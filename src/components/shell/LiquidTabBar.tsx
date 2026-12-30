import type { BottomTabBarProps } from 'expo-router/tabs';
import { Platform, Pressable, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_PILL_HEIGHT, TAB_BAR_WRAP_PAD, TABLET_CONTENT_MAX } from '@/constants/layout';
import { TAB_MOTION } from '@/constants/tabMotion';
import { useIsTablet } from '@/hooks/useIsTablet';
import { useLiquidTab } from '@/hooks/useLiquidTab';
import { makeStyles } from '@/theme';

import { AnimatedIcon } from '../AnimatedIcon';
import { GlassSurface } from '../GlassSurface';
import type { IconName } from '../Icon';
import { ThemedText } from '../ThemedText';

// Custom Android and web tabs. UIKit renders the iOS bar in the tabs layout.

export const TAB_ICONS: Record<string, IconName> = {
  dashboard: 'home',
  appointments: 'calendar',
  schedule: 'clock',
  patients: 'patientGroup',
  more: 'grid',
};

/** Vertical space tab screens reserve so their last row clears the pill. */
export const useTabBarClearance = (): number => {
  const insets = useSafeAreaInsets();
  const bar = TAB_BAR_PILL_HEIGHT + TAB_BAR_WRAP_PAD * 2;
  // UIKit reports the native tab bar as part of the screen inset.
  if (Platform.OS === 'ios' && insets.bottom >= TAB_BAR_PILL_HEIGHT) return Math.max(bar, insets.bottom);
  return bar + insets.bottom;
};

const useStyles = makeStyles((theme) => ({
  band: { backgroundColor: 'transparent', position: 'absolute', left: 0, right: 0, bottom: 0 },
  wrap: { paddingHorizontal: theme.spacing.md, paddingTop: TAB_BAR_WRAP_PAD },
  // The glass clips to the pill, so the shadow lives on this wrapper.
  pillShadow: { backgroundColor: theme.colors.glassFill, borderRadius: theme.radius.pill, ...theme.shadow.floating },
  pillTablet: { width: '100%', maxWidth: TABLET_CONTENT_MAX, alignSelf: 'center' },
  pill: {
    borderRadius: theme.radius.pill,
    minHeight: TAB_BAR_PILL_HEIGHT,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  iconChip: { height: TAB_MOTION.chipHeight, justifyContent: 'center', alignItems: 'center' },
  bubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: TAB_MOTION.chipHeight,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glassActive,
  },
  item: { flex: 1, minWidth: 0, minHeight: theme.control.iconButton, alignItems: 'center', justifyContent: 'center' },
}));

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
    <View testID="tab-overlay" pointerEvents="box-none" style={[styles.band, { paddingBottom: insets.bottom }]}>
      <View pointerEvents="box-none" style={styles.wrap}>
        <View style={[styles.pillShadow, isTablet && styles.pillTablet]}>
          <GlassSurface style={styles.pill}>
            <GestureDetector gesture={liquid.pan}>
              <View collapsable={false} style={styles.row} onLayout={liquid.onLayout} accessibilityRole="tablist">
                {liquid.ready ? <Animated.View pointerEvents="none" style={[styles.bubble, liquid.bubbleStyle]} /> : null}
                {state.routes.map((route, index) => {
                  const options = descriptors[route.key]?.options;
                  const label = typeof options?.tabBarLabel === 'string' ? options.tabBarLabel : options?.title ?? route.name;
                  const focused = state.index === index;
                  const icon = TAB_ICONS[route.name] ?? 'grid';
                  const color = focused ? 'tabSelected' : 'tabIdle';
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
                      <View style={styles.iconChip}>
                        <AnimatedIcon animation="pop" trigger={focused} name={icon} filled={focused} size={24} color={color} />
                      </View>
                      <ThemedText
                        variant="micro"
                        weight="semibold"
                        color={color}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={10 / 11}
                        importantForAccessibility="no"
                      >
                        {label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </GestureDetector>
          </GlassSurface>
        </View>
      </View>
    </View>
  );
}

import { Pressable, ScrollView, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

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
  count: {
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceMuted,
  },
  countActive: { backgroundColor: theme.colors.onBrandSurfaceSelected },
}));

/** The segmented row under a header (Day / Week / List, …). */
export function SubTabs<K extends string>({ tabs, value, onChange, style }: SubTabsProps<K>) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={[styles.content, style]}
      accessibilityRole="tablist"
    >
      <View style={styles.group}>
        {tabs.map((tab, index) => {
          const active = tab.key === value;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onChange(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tab, index > 0 && styles.divider, active && styles.active]}
            >
              <ThemedText variant="label" color={active ? 'primaryText' : 'textBody'}>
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

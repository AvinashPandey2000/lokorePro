import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

import { ThemedText } from './ThemedText';

export interface UnderlineTab<K extends string> {
  key: K;
  label: string;
  /** Appended to the label ("Visits 1"). */
  count?: number;
}

export interface UnderlineTabsProps<K extends string> {
  tabs: readonly UnderlineTab<K>[];
  value: K;
  onChange: (key: K) => void;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
    // Overlaps the row's hairline so the active bar sits on it.
    marginBottom: -1,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  active: { borderBottomColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
}));

/**
 * Equal-width text tabs with an underline on the selected one — the section
 * switcher of record screens (patient file, invitations). Labels wrap on narrow screens.
 */
export function UnderlineTabs<K extends string>({ tabs, value, onChange, style }: UnderlineTabsProps<K>) {
  const styles = useStyles();
  return (
    <View accessibilityRole="tablist" style={[styles.row, style]}>
      {tabs.map((tab) => {
        const active = tab.key === value;
        const label = tab.count === undefined ? tab.label : `${tab.label} ${tab.count}`;
        return (
          <Pressable
            key={tab.key}
            onPress={() => {
              if (!active) void hapticSelection();
              onChange(tab.key);
            }}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [styles.tab, active && styles.active, pressed && styles.pressed]}
          >
            <ThemedText
              variant="label"
              weight="semibold"
              color={active ? 'primary' : 'textMuted'}
              align="center"
            >
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

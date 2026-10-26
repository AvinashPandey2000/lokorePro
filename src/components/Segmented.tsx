import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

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
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: theme.control.iconButton,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  active: { backgroundColor: theme.colors.card, ...theme.shadow.raised },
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
  const lg = size === 'lg';
  return (
    <View style={[lg ? styles.trackLg : styles.trackSm, style]} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const active = option.key === value;
        const color = active ? 'primary' : 'textMuted';
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.item, active && styles.active]}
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

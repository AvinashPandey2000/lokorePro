import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { PressableScale } from './PressableScale';
import { ThemedText } from './ThemedText';

export interface ChipProps {
  label: string;
  count?: number;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  chip: {
    minWidth: theme.control.iconButton,
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: theme.control.borderWidth,
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
  },
  active: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
  label: { flexShrink: 1 },
  count: {
    minWidth: 20,
    minHeight: 20,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
  },
  countActive: { backgroundColor: theme.colors.primary },
}));


/** A filter pill above lists, with an optional count bubble. */
export function Chip({ label, count, active = false, onPress, style }: ChipProps) {
  const styles = useStyles();
  return (
    <PressableScale
      scale="chip"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={count !== undefined ? `${label} ${count}` : label}
      style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed, style]}
    >
      <ThemedText variant="bodyMedium" style={styles.label} color={active ? 'primaryStrong' : 'textBody'} numberOfLines={1}>
        {label}
      </ThemedText>
      {count !== undefined ? (
        <View style={[styles.count, active && styles.countActive]}>
          <ThemedText variant="caption" weight="semibold" color={active ? 'primaryText' : 'textBody'}>
            {count}
          </ThemedText>
        </View>
      ) : null}
    </PressableScale>
  );
}

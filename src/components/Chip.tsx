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
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: theme.control.borderWidth,
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
  },
  active: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
  },
  countActive: { backgroundColor: theme.colors.primary },
}));

// Visually 36pt; the slop keeps the touch target at 44pt.
const CHIP_HIT_SLOP = { top: 4, bottom: 4 };

/** A filter pill above lists, with an optional count bubble. */
export function Chip({ label, count, active = false, onPress, style }: ChipProps) {
  const styles = useStyles();
  return (
    <PressableScale
      scale="chip"
      onPress={onPress}
      hitSlop={CHIP_HIT_SLOP}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={count !== undefined ? `${label} ${count}` : label}
      style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed, style]}
    >
      <ThemedText variant="label" weight="semibold" color={active ? 'primaryStrong' : 'textBody'} numberOfLines={1}>
        {label}
      </ThemedText>
      {count !== undefined ? (
        <View style={[styles.count, active && styles.countActive]}>
          <ThemedText variant="tab" weight="semibold" color={active ? 'primaryText' : 'textBody'} maxFontSizeMultiplier={1.2}>
            {count}
          </ThemedText>
        </View>
      ) : null}
    </PressableScale>
  );
}

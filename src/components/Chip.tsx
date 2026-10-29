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
    minHeight: theme.control.iconButton,
    paddingHorizontal: theme.spacing.md,
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  active: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
}));

/** A filter pill above lists. */
export function Chip({ label, count, active = false, onPress, style }: ChipProps) {
  const styles = useStyles();
  const text = count !== undefined ? `${label}  ${count}` : label;
  return (
    <PressableScale
      scale="chip"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={text}
      style={({ pressed }) => [styles.chip, active && styles.active, pressed && styles.pressed, style]}
    >
      <ThemedText variant="label" weight="semibold" color={active ? 'primaryText' : 'textBody'} numberOfLines={1}>
        {text}
      </ThemedText>
    </PressableScale>
  );
}

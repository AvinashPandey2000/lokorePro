import type { ReactNode } from 'react';
import { Keyboard, Pressable, View } from 'react-native';

import { iconSize, makeStyles, useTheme } from '@/theme';

import { badgeColors } from './Badge';
import type { BadgeTone } from './Badge';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export interface PickerFieldProps {
  label: string;
  filter?: 'default' | BadgeTone;
  /** Formatted value, or empty to show the placeholder. */
  display: string;
  placeholder: string;
  icon: IconName;
  leading?: ReactNode;
  onOpen: () => void;
  error?: string | null;
  expanded?: boolean;
  disabled?: boolean;
}

const useStyles = makeStyles(theme => ({
  container: { gap: theme.spacing.sm },
  field: {
    minHeight: theme.control.inputHeight,
    paddingVertical: theme.spacing.sm,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.control.inputPadding,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  withLeading: {
    paddingLeft: theme.spacing.md,
    borderColor: theme.colors.borderStrong,
  },
  filter: {
    minHeight: theme.control.buttonHeightCompact,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    borderColor: theme.colors.borderStrong,
  },
  invalid: { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerSurface },
  pressed: { opacity: theme.opacity.pressed },
  value: { flex: 1 },
}));

/** A read-only field that opens a picker — shares TextField's look. */
export function PickerField({
  label,
  filter,
  display,
  placeholder,
  icon,
  leading,
  onOpen,
  error,
  expanded = false,
  disabled = false,
}: PickerFieldProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tone = filter && filter !== 'default' ? badgeColors[filter] : undefined;
  const foreground = tone?.fg ?? 'primaryStrong';
  const tint = tone && { backgroundColor: colors[tone.bg], borderColor: colors[foreground] };
  return (
    <View style={styles.container}>
      {filter ? null : (
        <ThemedText variant="label" weight="semibold" color="textBody">
          {label}
        </ThemedText>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${display || placeholder}`}
        accessibilityState={{ expanded, disabled }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss();
          onOpen();
        }}
        style={({ pressed }) => [
          styles.field,
          !!leading && !filter && styles.withLeading,
          filter && styles.filter,
          tint,
          !!error && styles.invalid,
          (pressed || disabled) && styles.pressed,
        ]}
      >
        {leading}
        <ThemedText
          variant={filter ? 'subtext' : 'body'}
          weight={filter ? 'semibold' : 'regular'}
          color={filter ? foreground : display ? 'text' : 'textSubtle'}
          style={styles.value}
        >
          {display || placeholder}
        </ThemedText>
        <Icon name={icon} size={filter ? iconSize.sm : iconSize.md} color={filter ? foreground : 'primary'} />
      </Pressable>
      {error ? (
        <ThemedText variant="caption" color="danger" weight="medium" accessibilityRole="alert">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

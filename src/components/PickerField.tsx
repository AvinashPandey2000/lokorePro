import { Keyboard, Pressable, View } from 'react-native';

import { makeStyles } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export interface PickerFieldProps {
  label: string;
  /** Formatted value, or empty to show the placeholder. */
  display: string;
  placeholder: string;
  icon: IconName;
  onOpen: () => void;
  error?: string | null;
  expanded?: boolean;
}

const useStyles = makeStyles((theme) => ({
  container: { gap: theme.spacing.sm },
  field: {
    minHeight: theme.control.inputHeight,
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
  invalid: { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerSurface },
  pressed: { opacity: theme.opacity.pressed },
  value: { flex: 1 },
}));

/** A read-only field that opens a picker — shares TextField's look. */
export function PickerField({ label, display, placeholder, icon, onOpen, error, expanded = false }: PickerFieldProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <ThemedText variant="label">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${display || placeholder}`}
        accessibilityState={{ expanded }}
        onPress={() => {
          Keyboard.dismiss();
          onOpen();
        }}
        style={({ pressed }) => [styles.field, !!error && styles.invalid, pressed && styles.pressed]}
      >
        <ThemedText color={display ? 'text' : 'textSubtle'} style={styles.value} numberOfLines={1}>
          {display || placeholder}
        </ThemedText>
        <Icon name={icon} size={22} color="primary" />
      </Pressable>
      {error ? (
        <ThemedText variant="caption" color="danger" weight="medium" accessibilityRole="alert">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

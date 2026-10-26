import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { Icon } from './Icon';
import { ThemedText } from './ThemedText';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  error?: boolean;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: theme.control.iconButton },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.borderStrong,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary },
  error: { borderColor: theme.colors.danger },
  label: { flexShrink: 1 },
}));

export function Checkbox({ checked, onChange, label, error = false, style }: CheckboxProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={[styles.row, style]}
    >
      <View style={[styles.box, checked && styles.checked, error && !checked && styles.error]}>
        {checked ? <Icon name="check" size={15} color="primaryText" /> : null}
      </View>
      {label ? (
        <ThemedText color="textBody" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

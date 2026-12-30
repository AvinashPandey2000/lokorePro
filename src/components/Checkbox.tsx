import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { ThemedText } from './ThemedText';

export interface CheckboxProps {
  checked: boolean;
  disabled?: boolean;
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
    borderRadius: theme.radius.sm,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.borderStrong,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary },
  error: { borderColor: theme.colors.danger },
  label: { flexShrink: 1 },
  hidden: { opacity: 0 },
}));

export function Checkbox({ checked, disabled = false, onChange, label, error = false, style }: CheckboxProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      disabled={disabled}
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      style={[styles.row, style]}
    >
      <View style={[styles.box, checked && styles.checked, error && !checked && styles.error]}>
        {/* Always mounted so checking pops the mark instead of snapping it in. */}
        <AnimatedIcon
          animation="pop"
          trigger={checked}
          name="check"
          size={15}
          color="primaryText"
          containerStyle={!checked && styles.hidden}
        />
      </View>
      {label ? (
        <ThemedText color="textBody" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

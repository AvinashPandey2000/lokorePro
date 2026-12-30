import { forwardRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { makeStyles, textScaling, useTheme } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

// The one text input (DESIGN_RULES §5): label above with 8pt spacing, 48pt
// field, primary border on focus, danger border + message below on error.

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  /** A message turns the field red and is announced to screen readers. */
  error?: string | null;
  helper?: string;
  /** Rendered beside the field (e.g. the country dial picker). */
  leftSlot?: ReactNode;
  leftIcon?: IconName;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  variant?: 'default' | 'prominent';
  /** Taller multi-line field. */
  multiline?: boolean;
}

const useStyles = makeStyles((theme) => ({
  container: { gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  fieldWrap: { flex: 1, minWidth: 0, justifyContent: 'center' },
  input: {
    fontFamily: theme.typography.body.fontFamily,
    fontSize: theme.typography.body.fontSize,
    fontWeight: theme.typography.body.fontWeight,
    letterSpacing: theme.typography.body.letterSpacing,
    includeFontPadding: false,
    minHeight: theme.control.inputHeight,
    borderWidth: theme.control.borderWidth,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.control.inputPadding,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  prominent: { borderColor: theme.colors.borderStrong },
  // Let UITextField centre the font and caret using native single-line metrics.
  bodyLineHeight: { lineHeight: theme.typography.body.lineHeight },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: theme.spacing.md },
  search: { borderWidth: 1, paddingLeft: theme.spacing.lg + theme.iconSize.lg + theme.spacing.sm },
  searchIcon: { left: theme.spacing.lg },
  withLeftIcon: { paddingLeft: theme.spacing.md + theme.iconSize.md + theme.spacing.sm },
  withToggle: { paddingRight: theme.control.iconButton + theme.spacing.xs },
  focused: { borderColor: theme.colors.primary },
  invalid: { borderColor: theme.colors.danger, backgroundColor: theme.colors.dangerSurface },
  disabled: { opacity: theme.opacity.disabled },
  leftIcon: { position: 'absolute', left: theme.spacing.md, zIndex: 1 },
  toggle: {
    position: 'absolute',
    right: 2,
    width: theme.control.iconButton,
    height: theme.control.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    error,
    helper,
    leftSlot,
    leftIcon,
    disabled = false,
    secureTextEntry,
    containerStyle,
    variant = 'default',
    multiline = false,
    onFocus,
    onBlur,
    accessibilityLabel,
    ...props
  },
  ref,
) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const invalid = !!error;
  const search = leftIcon === 'search';
  const clearable = search && !disabled && !secureTextEntry && !!props.value && !!props.onChangeText;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <ThemedText variant="label" weight="semibold" color="textBody">
          {label}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        {leftSlot}
        <View style={styles.fieldWrap}>
          {leftIcon ? (
            <View style={[styles.leftIcon, search && styles.searchIcon]} pointerEvents="none">
              <Icon name={leftIcon} size={search ? theme.iconSize.lg : theme.iconSize.md} color={focused || search ? 'primaryStrong' : 'textMuted'} />
            </View>
          ) : null}
          <TextInput
            {...textScaling}
            ref={ref}
            editable={!disabled}
            multiline={multiline}
            secureTextEntry={hidden}
            placeholderTextColor={theme.colors.textSubtle}
            cursorColor={theme.colors.primary}
            selectionColor={theme.colors.primary}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ disabled }}
            aria-invalid={invalid}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[
              styles.input,
              (multiline || Platform.OS !== 'ios') && styles.bodyLineHeight,
              variant === 'prominent' && styles.prominent,
              multiline && styles.multiline,
              leftIcon && styles.withLeftIcon,
              search && styles.search,
              (secureTextEntry || clearable) && styles.withToggle,
              focused && styles.focused,
              invalid && styles.invalid,
              disabled && styles.disabled,
            ]}
            {...props}
          />
          {clearable ? (
            <Pressable onPress={() => props.onChangeText?.('')} accessibilityRole="button" accessibilityLabel={t('common.clearSearch')} style={styles.toggle}>
              <Icon name="closeCircle" size={theme.iconSize.md} color="textMuted" />
            </Pressable>
          ) : null}
          {secureTextEntry ? (
            <Pressable
              onPress={() => setHidden((value) => !value)}
              accessibilityRole="button"
              accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
              style={styles.toggle}
            >
              <AnimatedIcon animation="pop" trigger={hidden ? 1 : 2} name={hidden ? 'eye' : 'eyeOff'} size={20} color="textMuted" />
            </Pressable>
          ) : null}
        </View>
      </View>
      {invalid ? (
        <ThemedText variant="caption" color="danger" weight="medium" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : helper ? (
        <ThemedText variant="caption" color="textMuted">
          {helper}
        </ThemedText>
      ) : null}
    </View>
  );
});

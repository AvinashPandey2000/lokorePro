import { ActivityIndicator, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { TactilePressable, type TactilePressableProps } from './TactilePressable';
import { AppText } from './AppText';

// The one button (DESIGN_RULES §5): medium radius, 48pt default / 44pt compact,
// spinner inside while loading (width does not jump), presses blocked while
// busy, spring scale + 0.85 opacity pressed feedback.

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'dangerSoft';
export type ButtonSize = 'default' | 'compact';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  hapticType?: TactilePressableProps['hapticType'];
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: IconName;
  iconRight?: IconName;
  /** Stretch to the parent's width (forms). Defaults to true. */
  fullWidth?: boolean;
  /** Share row height with an adjacent action, leaving room for translated labels. */
  paired?: boolean;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  base: {
    minHeight: theme.control.buttonHeight,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.control.borderWidth,
  },
  compact: {
    minHeight: theme.control.buttonHeightCompact,
    paddingHorizontal: theme.spacing.lg,
  },
  fullWidth: { alignSelf: 'stretch' },
  paired: { flexGrow: 1, paddingHorizontal: theme.spacing.sm },
  primary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
    ...theme.shadow.button,
  },
  secondary: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primarySoft },
  ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  destructive: { backgroundColor: theme.colors.danger, borderColor: theme.colors.danger },
  // Secondary-weight destructive action (Cancel appointment) next to a soft CTA.
  dangerSoft: { backgroundColor: theme.colors.dangerSurface, borderColor: theme.colors.dangerBorder },
  pressed: { opacity: theme.opacity.pressed },
  disabled: { opacity: theme.opacity.disabled },
  content: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, maxWidth: '100%' },
  label: { flexShrink: 1 },
  // Keeps the button's size while the spinner replaces the label.
  hidden: { opacity: 0 },
  spinner: { position: 'absolute' },
}));

const LABEL_COLOR: Record<ButtonVariant, ColorRole> = {
  primary: 'primaryText',
  secondary: 'primaryStrong',
  ghost: 'primary',
  destructive: 'primaryText',
  dangerSoft: 'danger',
};

export function Button({
  title,
  hapticType,
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  fullWidth = true,
  paired = false,
  style,
  onPress,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  const Surface = hapticType ? TactilePressable : PressableScale;
  const isDisabled = !!disabled || loading;
  const labelColor = variant === 'destructive' ? 'onBrand' : LABEL_COLOR[variant];

  return (
    <Surface
      {...(hapticType && { hapticType })}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'compact' && styles.compact,
        fullWidth && styles.fullWidth,
        paired && styles.paired,
        styles[variant],
        pressed && !isDisabled && styles.pressed,
        isDisabled && !loading && styles.disabled,
        style,
      ]}
      {...props}
    >
      {/* collapsable={false}: toggling opacity would flip this view between
          flattened and real on Android Fabric in the same commit that inserts
          the spinner, which crashes with "child already has a parent". */}
      <View collapsable={false} style={[styles.content, loading && styles.hidden]}>
        {iconLeft ? <Icon name={iconLeft} size={theme.iconSize.md} color={labelColor} /> : null}
        <AppText variant="bodyMedium" color={labelColor} align="center" style={styles.label}>
          {title}
        </AppText>
        {iconRight ? <Icon name={iconRight} size={theme.iconSize.md} color={labelColor} /> : null}
      </View>
      {loading ? (
        <ActivityIndicator style={styles.spinner} color={theme.colors[labelColor]} size="small" />
      ) : null}
    </Surface>
  );
}

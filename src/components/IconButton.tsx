import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { iconSize, makeStyles } from '@/theme';
import type { ColorRole } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import type { IconAnimation } from './AnimatedIcon';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { ThemedText } from './ThemedText';

export interface IconButtonProps {
  icon: IconName;
  /** Required: an icon alone carries no meaning for a screen reader. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  color?: ColorRole;
  /** Shows a small dot (unread notifications). */
  dot?: boolean;
  /** Count bubble on the top-right corner (unread notifications). Hidden at 0. */
  badge?: number;
  /** Glyph size; defaults to `iconSize.md`. */
  glyphSize?: number;
  variant?: 'outlined' | 'plain' | 'soft';
  disabled?: boolean;
  /** Micro-interaction played on the glyph when `animationTrigger` turns truthy. */
  animation?: IconAnimation;
  animationTrigger?: unknown;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  base: {
    width: theme.control.iconButton,
    height: theme.control.iconButton,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soft: { backgroundColor: theme.colors.primarySoft },
  danger: { backgroundColor: theme.colors.dangerSurface },
  outlined: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border },
  pressed: { opacity: theme.opacity.pressed },
  disabled: { opacity: theme.opacity.disabled },
  dot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.card,
  },
  badge: {
    position: 'absolute',
    top: -theme.spacing.sm,
    right: -theme.spacing.xs,
    minWidth: 20,
    height: 20,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderColor: theme.colors.card,
    backgroundColor: theme.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

/** A 44×44 icon-only button (DESIGN_RULES §5). */
export function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  color = 'primary',
  dot = false,
  badge = 0,
  glyphSize = iconSize.md,
  variant = 'outlined',
  disabled = false,
  animation,
  animationTrigger,
  style,
}: IconButtonProps) {
  const styles = useStyles();
  return (
    <PressableScale
      scale="icon"
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        variant === 'outlined' && styles.outlined,
        variant === 'soft' && (color === 'danger' ? styles.danger : styles.soft),
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {animation ? (
        <AnimatedIcon name={icon} size={glyphSize} color={color} animation={animation} trigger={animationTrigger} />
      ) : (
        <Icon name={icon} size={glyphSize} color={color} />
      )}
      {dot ? <View style={styles.dot} /> : null}
      {badge > 0 ? (
        <View style={styles.badge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <ThemedText variant="tab" weight="bold" color="primaryText" maxFontSizeMultiplier={1}>
            {badge > 99 ? '99+' : badge}
          </ThemedText>
        </View>
      ) : null}
    </PressableScale>
  );
}

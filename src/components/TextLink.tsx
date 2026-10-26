import { Pressable } from 'react-native';

import { makeStyles } from '@/theme';
import type { TypographyRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export interface TextLinkProps {
  label: string;
  onPress: () => void;
  iconRight?: IconName;
  variant?: TypographyRole;
  accessibilityLabel?: string;
}

const useStyles = makeStyles((theme) => ({
  link: {
    minHeight: theme.control.iconButton,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    alignSelf: 'flex-start',
  },
  pressed: { opacity: theme.opacity.pressed },
}));

/** An inline text action with a 44pt touch target. */
export function TextLink({ label, onPress, iconRight, variant = 'label', accessibilityLabel }: TextLinkProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <ThemedText variant={variant} weight="semibold" color="primary">
        {label}
      </ThemedText>
      {iconRight ? <Icon name={iconRight} size={16} color="primary" /> : null}
    </Pressable>
  );
}

import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { iconSize, makeStyles } from '@/theme';
import type { ColorRole, TypographyRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

type MetaVariant = Extract<TypographyRole, 'caption' | 'label' | 'body'>;

export interface MetaTextProps {
  icon: IconName;
  children: string;
  variant?: MetaVariant;
  color?: ColorRole;
  iconColor?: ColorRole;
  glyphSize?: number;
  numberOfLines?: number;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.xs, minWidth: 0 },
  // Each icon box is exactly one text line tall, so the icon centres on the
  // first line and stays put when an address or French label wraps.
  caption: { height: theme.typography.caption.lineHeight, justifyContent: 'center' },
  label: { height: theme.typography.label.lineHeight, justifyContent: 'center' },
  body: { height: theme.typography.body.lineHeight, justifyContent: 'center' },
  text: { flexShrink: 1 },
}));

/** Inline icon + short fact (site, phone, date) under a title. */
export function MetaText({ icon, children, variant = 'caption', color = 'textMuted', iconColor, glyphSize, numberOfLines, style }: MetaTextProps) {
  const styles = useStyles();
  return (
    <View style={[styles.row, style]}>
      <View style={styles[variant]}>
        <Icon name={icon} size={glyphSize ?? (variant === 'body' ? iconSize.md : iconSize.sm)} color={iconColor ?? color} />
      </View>
      <ThemedText variant={variant} color={color} numberOfLines={numberOfLines} style={styles.text}>
        {children}
      </ThemedText>
    </View>
  );
}

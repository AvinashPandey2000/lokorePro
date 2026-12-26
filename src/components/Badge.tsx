import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { iconSize, makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

export interface BadgeProps {
  label: string | number;
  tone?: BadgeTone;
  /** Optional leading glyph (insurance, status) in the badge's own colour. */
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

export const badgeColors: Record<BadgeTone, { bg: ColorRole; fg: ColorRole }> = {
  neutral: { bg: 'surfaceMuted', fg: 'textBody' },
  success: { bg: 'successSurface', fg: 'primaryStrong' },
  warning: { bg: 'warningSurface', fg: 'warning' },
  danger: { bg: 'dangerSurface', fg: 'danger' },
  info: { bg: 'infoSurface', fg: 'primaryStrong' },
  brand: { bg: 'primary', fg: 'primaryText' },
};

const useStyles = makeStyles((theme) => ({
  text: { flexShrink: 1 },
  base: {
    maxWidth: '100%',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.pill,
  },
}));

/** A status label. Meaning is always in the text, never the colour alone. */
export function Badge({ label, tone = 'neutral', icon, style }: BadgeProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { bg, fg } = badgeColors[tone];
  return (
    <View style={[styles.base, { backgroundColor: theme.colors[bg] }, style]}>
      {icon ? <Icon name={icon} size={iconSize.xs} color={fg} /> : null}
      <ThemedText variant="caption" weight="semibold" color={fg} style={styles.text}>
        {label}
      </ThemedText>
    </View>
  );
}

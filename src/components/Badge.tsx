import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { ThemedText } from './ThemedText';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

export interface BadgeProps {
  label: string | number;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<BadgeTone, { bg: ColorRole; fg: ColorRole }> = {
  neutral: { bg: 'surfaceMuted', fg: 'textBody' },
  success: { bg: 'successSurface', fg: 'primaryStrong' },
  warning: { bg: 'warningSurface', fg: 'warning' },
  danger: { bg: 'dangerSurface', fg: 'danger' },
  info: { bg: 'infoSurface', fg: 'primaryStrong' },
  brand: { bg: 'primary', fg: 'primaryText' },
};

const useStyles = makeStyles((theme) => ({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
}));

/** A status label. Meaning is always in the text, never the colour alone. */
export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { bg, fg } = TONES[tone];
  return (
    <View style={[styles.base, { backgroundColor: theme.colors[bg] }, style]}>
      <ThemedText variant="caption" weight="semibold" color={fg} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

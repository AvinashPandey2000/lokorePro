import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/theme';

export interface ProgressBarProps {
  /** 0–100, clamped. */
  pct: number;
  height?: number;
  tone?: 'primary' | 'accent' | 'warning';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  track: { width: '100%', backgroundColor: theme.colors.surfaceMuted, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: theme.radius.pill },
}));

export function ProgressBar({ pct, height = 8, tone = 'primary', accessibilityLabel, style }: ProgressBarProps) {
  const theme = useTheme();
  const styles = useStyles();
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[styles.track, { height, borderRadius: height }, style]}
    >
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: theme.colors[tone] }]} />
    </View>
  );
}

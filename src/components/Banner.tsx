import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

export type BannerTone = 'danger' | 'info' | 'warning' | 'success';

export interface BannerProps {
  /** Falsy renders nothing, so call sites can pass state straight through. */
  message?: string | null;
  title?: string;
  tone?: BannerTone;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<BannerTone, { bg: ColorRole; border: ColorRole; fg: ColorRole; icon: IconName }> = {
  danger: { bg: 'dangerSurface', border: 'dangerBorder', fg: 'danger', icon: 'alertCircle' },
  info: { bg: 'infoSurface', border: 'infoBorder', fg: 'primaryStrong', icon: 'info' },
  warning: { bg: 'warningSurface', border: 'borderStrong', fg: 'warning', icon: 'warningTriangle' },
  success: { bg: 'successSurface', border: 'infoBorder', fg: 'primaryStrong', icon: 'checkCircle' },
};

const useStyles = makeStyles((theme) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  body: { flex: 1, gap: theme.spacing.xs },
}));

/** Form-level or screen-level message (DESIGN_RULES §6–7). Icon + text, never colour alone. */
export function Banner({ message, title, tone = 'danger', style }: BannerProps) {
  const theme = useTheme();
  const styles = useStyles();
  if (!message) return null;
  const colors = TONES[tone];
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.banner, { backgroundColor: theme.colors[colors.bg], borderColor: theme.colors[colors.border] }, style]}
    >
      <Icon name={colors.icon} size={18} color={colors.fg} />
      <View style={styles.body}>
        {title ? (
          <ThemedText variant="label" color={colors.fg}>
            {title}
          </ThemedText>
        ) : null}
        <ThemedText color={colors.fg}>{message}</ThemedText>
      </View>
    </View>
  );
}

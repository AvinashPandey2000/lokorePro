import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { ThemedText } from './ThemedText';

export type AvatarTone = 'brand' | 'accent' | 'muted';

export interface AvatarProps {
  /** Initials are derived from the first two words. */
  name?: string;
  initials?: string;
  size?: number;
  tone?: AvatarTone;
  square?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const initialsOf = (name = ''): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('') || '?';

const TONES: Record<AvatarTone, { bg: ColorRole; fg: ColorRole }> = {
  brand: { bg: 'primary', fg: 'primaryText' },
  accent: { bg: 'warningSurface', fg: 'warning' },
  muted: { bg: 'surfaceMuted', fg: 'textBody' },
};

/** Decorative: the name is always shown next to it, so it is hidden from screen readers. */
export function Avatar({ name, initials, size = 40, tone = 'brand', square = false, style }: AvatarProps) {
  const theme = useTheme();
  const colors = TONES[tone];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: square ? theme.radius.md : size / 2,
          backgroundColor: theme.colors[colors.bg],
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <ThemedText weight="bold" color={colors.fg} style={{ fontSize: size * 0.36, lineHeight: size * 0.5 }} maxFontSizeMultiplier={1.2}>
        {initials ?? initialsOf(name)}
      </ThemedText>
    </View>
  );
}

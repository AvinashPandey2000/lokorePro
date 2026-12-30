import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { avatarSize, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { ThemedText } from './ThemedText';

export type AvatarTone = 'brand' | 'accent' | 'muted';

export interface AvatarProps {
  /** Initials are derived from the first two words. */
  name?: string;
  initials?: string;
  /** Profile photo. Initials show while it loads and if it fails. */
  uri?: string | null;
  /** Diameter; prefer the `avatarSize` tokens so people look the same everywhere. */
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
  muted: { bg: 'surfaceMuted', fg: 'primaryStrong' },
};

/**
 * Decorative: the name is always shown next to it, so it is hidden from screen
 * readers. Photos are cropped to fill (`cover`) and clipped to the shape.
 */
export function Avatar({ name, initials, uri, size = avatarSize.md, tone = 'brand', square = false, style }: AvatarProps) {
  const theme = useTheme();
  const colors = TONES[tone];
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = !!uri && failedUri !== uri;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: square ? theme.radius.md : theme.radius.full,
          backgroundColor: theme.colors[colors.bg],
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <ThemedText
        variant={size >= avatarSize.lg ? 'h2' : size >= avatarSize.md ? 'bodyMedium' : 'subtext'}
        weight="semibold"
        accessibilityRole="text"
        color={colors.fg}
        numberOfLines={1}
      >
        {initials ?? initialsOf(name)}
      </ThemedText>
      {showPhoto ? (
        <Image
          testID="avatar-photo"
          source={{ uri }}
          recyclingKey={uri}
          contentFit="cover"
          transition={theme.motion.duration.base}
          onError={() => setFailedUri(uri)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

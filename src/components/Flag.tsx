import { Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { iconSize } from '@/theme';

export interface FlagProps {
  /** An emoji flag (see `LANGUAGE_META`, `COUNTRIES`). */
  emoji: string;
  size?: number;
  style?: StyleProp<TextStyle>;
}

/**
 * A country/locale flag. Emoji render natively on iOS and Android (no image
 * assets or library for a handful of flags). Decorative: the language or
 * country name is always shown beside it.
 */
export function Flag({ emoji, size = iconSize.lg, style }: FlagProps) {
  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      allowFontScaling={false}
      style={[{ fontSize: size * 0.85, lineHeight: size, width: size, textAlign: 'center', includeFontPadding: false }, style]}
    >
      {emoji}
    </Text>
  );
}

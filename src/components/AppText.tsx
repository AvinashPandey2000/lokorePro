import { Text } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';

import { fontFace, textScaling, useTheme } from '@/theme';
import type { ColorRole, fontFamily, TypographyRole } from '@/theme';

// The one text component (DESIGN_RULES §2). Pick a typography role and a colour
// role; `weight` swaps only the font face for emphasis within a role.

export type TextWeight = keyof typeof fontFamily;

export interface AppTextProps extends TextProps {
  variant?: TypographyRole;
  color?: ColorRole;
  weight?: TextWeight;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export function AppText({
  variant = 'body',
  color = 'text',
  weight,
  align,
  style,
  accessibilityRole,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const appearance: TextStyle = {
    includeFontPadding: false,
    color: theme.colors[color],
    ...(weight && fontFace(weight)),
    ...(align && { textAlign: align }),
  };
  const isHeading = variant === 'h1' || variant === 'h2' || variant === 'h3';
  return (
    <Text
      {...textScaling}
      accessibilityRole={accessibilityRole ?? (isHeading ? 'header' : undefined)}
      style={[theme.typography[variant], appearance, style]}
      {...props}
    />
  );
}

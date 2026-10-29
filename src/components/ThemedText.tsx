import { Text } from 'react-native';
import type { TextProps } from 'react-native';

import { fontFamily, makeStyles, useTheme } from '@/theme';
import type { ColorRole, TypographyRole } from '@/theme';

// The one text component (DESIGN_RULES §2). Pick a typography role and a colour
// role; `weight` swaps only the font face for emphasis within a role.

export type TextWeight = keyof typeof fontFamily;

export interface ThemedTextProps extends TextProps {
  variant?: TypographyRole;
  color?: ColorRole;
  weight?: TextWeight;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

const useStyles = makeStyles((theme) => ({
  // Android pads glyphs for ascenders by default, which pushes text off-centre
  // next to icons and inside pills; line heights already reserve that space.
  base: { includeFontPadding: false },
  h1: theme.typography.h1,
  h2: theme.typography.h2,
  title: theme.typography.title,
  bodyLg: theme.typography.bodyLg,
  body: theme.typography.body,
  label: theme.typography.label,
  caption: theme.typography.caption,
  tab: theme.typography.tab,
}));

export function ThemedText({
  variant = 'body',
  color = 'text',
  weight,
  align,
  style,
  accessibilityRole,
  ...props
}: ThemedTextProps) {
  const theme = useTheme();
  const styles = useStyles();
  const isHeading = variant === 'h1' || variant === 'h2';
  return (
    <Text
      accessibilityRole={accessibilityRole ?? (isHeading ? 'header' : undefined)}
      style={[
        styles.base,
        styles[variant],
        { color: theme.colors[color] },
        weight ? { fontFamily: fontFamily[weight] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...props}
    />
  );
}

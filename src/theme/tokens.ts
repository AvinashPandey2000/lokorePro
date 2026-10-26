import type { TextStyle, ViewStyle } from 'react-native';

import { ACTIVE_COUNTRY, COUNTRY_PALETTES } from './palettes';
import type { ColorPalette } from './palettes';

// Scale half of the design system (DESIGN_RULES §2). Values are plain numbers:
// no module-load `Dimensions` scaling — layouts adapt through flexbox and
// `useWindowDimensions` instead.

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'Commissioner-Regular',
  medium: 'Commissioner-Medium',
  semibold: 'Commissioner-SemiBold',
  bold: 'Commissioner-Bold',
  extrabold: 'Commissioner-ExtraBold',
} as const;

type TypeRole = Required<Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight'>>;

export const typography = {
  h1: { fontFamily: fontFamily.extrabold, fontSize: 23, lineHeight: 30 },
  h2: { fontFamily: fontFamily.bold, fontSize: 19, lineHeight: 25 },
  title: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 22 },
  bodyLg: { fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fontFamily.regular, fontSize: 11, lineHeight: 15 },
} as const satisfies Record<string, TypeRole>;

export type TypographyRole = keyof typeof typography;

/** Standard control sizes (DESIGN_RULES §5). */
export const control = {
  buttonHeight: 50,
  buttonHeightCompact: 44,
  inputHeight: 48,
  borderWidth: 1.5,
  inputPadding: 14,
  iconButton: 44,
} as const;

export const opacity = {
  pressed: 0.85,
  disabled: 0.5,
} as const;

const makeShadows = (colors: ColorPalette, dark: boolean) =>
  ({
    card: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: dark ? 0.35 : 0.08,
      shadowRadius: 24,
      elevation: 6,
    },
    button: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: dark ? 0.2 : 0.3,
      shadowRadius: 14,
      elevation: 4,
    },
    raised: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: dark ? 0.4 : 0.12,
      shadowRadius: 3,
      elevation: 2,
    },
    floating: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: dark ? 0.45 : 0.12,
      shadowRadius: 20,
      elevation: 10,
    },
  }) as const satisfies Record<string, ViewStyle>;

export type ColorScheme = 'light' | 'dark';

export const createTheme = (scheme: ColorScheme) => {
  const colors = COUNTRY_PALETTES[ACTIVE_COUNTRY][scheme];
  return {
    scheme,
    dark: scheme === 'dark',
    colors,
    spacing,
    radius,
    typography,
    control,
    opacity,
    shadow: makeShadows(colors, scheme === 'dark'),
  } as const;
};

export type Theme = ReturnType<typeof createTheme>;
/** Every solid colour role (the gradient is an array, used only by gradient views). */
export type ColorRole = Exclude<keyof ColorPalette, 'brandGradient'>;

export const lightTheme = createTheme('light');
export const darkTheme = createTheme('dark');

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

// Healthcare reading scale (DESIGN_RULES §2): nothing that carries medical or
// appointment information goes below 12; body copy sits at ~1.45 line height
// so long French strings (accents, "œ", "ç") never clip.
export const typography = {
  h1: { fontFamily: fontFamily.bold, fontSize: 26, lineHeight: 32 },
  h2: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 26 },
  title: { fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 24 },
  bodyLg: { fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fontFamily.regular, fontSize: 12, lineHeight: 17 },
  /** Floating tab bar labels only — the one place 11pt is allowed. */
  tab: { fontFamily: fontFamily.medium, fontSize: 11, lineHeight: 14 },
} as const satisfies Record<string, TypeRole>;

export type TypographyRole = keyof typeof typography;

/** Icon sizes. Inline-with-caption icons use `sm`, list/field icons `md`, tab and hero icons `lg`. */
export const iconSize = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

/** Avatar diameters, so a person looks the same size in every list, card and sheet. */
export const avatarSize = {
  sm: 32,
  md: 40,
  lg: 52,
  xl: 64,
} as const;

/**
 * Motion tokens (DESIGN_RULES §2a). Short, physical, purposeful: presses
 * respond in one spring, entrances settle in ~300ms, lists stagger by a
 * fraction of that and cap so long lists never feel slow.
 */
export const motion = {
  duration: { fast: 150, base: 220, slow: 320 },
  /** Delay between staggered siblings, and how many siblings stagger at most. */
  stagger: 45,
  staggerMax: 6,
  /** Pixels an entering card travels upward. */
  enterOffset: 10,
  pressScale: { button: 0.97, card: 0.985, chip: 0.95, icon: 0.9 },
  spring: {
    press: { damping: 18, stiffness: 420, mass: 0.6 },
    settle: { damping: 20, stiffness: 220, mass: 0.8 },
    pop: { damping: 9, stiffness: 320, mass: 0.6 },
  },
} as const;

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
    // Soft, tight lift (design: 0 4px 14px -8px navy @ 14%).
    card: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: dark ? 0.3 : 0.07,
      shadowRadius: 10,
      elevation: 2,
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
    iconSize,
    avatarSize,
    motion,
    shadow: makeShadows(colors, scheme === 'dark'),
  } as const;
};

export type Theme = ReturnType<typeof createTheme>;
/** Every solid colour role (the gradient is an array, used only by gradient views). */
export type ColorRole = Exclude<keyof ColorPalette, 'brandGradient'>;

export const lightTheme = createTheme('light');
export const darkTheme = createTheme('dark');

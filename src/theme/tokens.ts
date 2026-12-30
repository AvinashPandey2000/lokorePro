import { Platform } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { moderateScale, scale } from 'react-native-size-matters';

import { ACTIVE_COUNTRY, COUNTRY_PALETTES } from './palettes';
import type { ColorPalette } from './palettes';

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  xxl: 32, // Legacy name for 3xl.
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
  pill: 9999,
} as const;

export const fontFamily = {
  regular: 'Commissioner-Regular',
  medium: 'Commissioner-Medium',
  semibold: 'Commissioner-SemiBold',
  bold: 'Commissioner-Bold',
  extrabold: 'Commissioner-ExtraBold',
} as const;

export const textScaling = { allowFontScaling: true, maxFontSizeMultiplier: 1.2 } as const;

const weights = {
  regular: '400', medium: '500', semibold: '600', bold: '700', extrabold: '800',
} as const;

export function fontFace(weight: keyof typeof fontFamily): Pick<TextStyle, 'fontFamily' | 'fontWeight'> {
  // Android bundles one asset per weight. Asking for bold again looks for a missing _bold.ttf.
  return { fontFamily: fontFamily[weight], fontWeight: Platform.OS === 'android' ? 'normal' : weights[weight] };
}

const guideline = 350;
const initialShortSide = scale(guideline);
const factor = 0.3;

export function createTypography(shortSide = initialShortSide) {
  // size-matters captures the initial window. Apply only the resize delta for
  // split view and cap growth at a large phone so tablet copy stays compact.
  const width = Math.max(320, Math.min(shortSide, 440));
  const resizeDelta = (width - initialShortSide) / guideline * factor;
  function role(size: number, height: number, weight: keyof typeof fontFamily, letterSpacing = 0) {
    const scaled = moderateScale(size, factor) + size * resizeDelta;
    const fontSize = Math.max(size === 11 ? 11 : 12, Math.round(scaled * 100) / 100);
    return {
      ...fontFace(weight),
      fontSize,
      lineHeight: height,
      letterSpacing,
    };
  }

  const h3 = role(15, 20, 'semibold');
  const bodyMedium = role(14, 20, 'medium');
  const micro = role(11, 14, 'medium');
  return {
    display: role(24, 30, 'bold', -0.4),
    h1: role(20, 26, 'bold', -0.3),
    h2: role(17, 22, 'semibold', -0.2),
    h3,
    body: role(14, 20, 'regular'),
    bodyMedium,
    subtext: role(12, 16, 'medium'),
    caption: role(12, 16, 'regular'),
    micro,
    // Existing callers share the same roles without duplicating measurements.
    title: h3,
    bodyLg: bodyMedium,
    label: bodyMedium,
    tab: micro,
  };
}

export const typography = createTypography();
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
  pressScale: { tactile: 0.96, button: 0.97, card: 0.985, chip: 0.95, icon: 0.9 },
  spring: {
    tactile: { damping: 15, stiffness: 300 },
    press: { damping: 18, stiffness: 420, mass: 0.6 },
    settle: { damping: 20, stiffness: 220, mass: 0.8 },
    pop: { damping: 9, stiffness: 320, mass: 0.6 },
  },
} as const;

/** Standard control sizes (DESIGN_RULES §5). */
export const control = {
  buttonHeight: 48,
  buttonHeightCompact: 44,
  inputHeight: 48,
  borderWidth: 1.5,
  inputPadding: spacing.md,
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

export const createTheme = (scheme: ColorScheme, shortSide?: number) => {
  const colors = COUNTRY_PALETTES[ACTIVE_COUNTRY][scheme];
  return {
    scheme,
    dark: scheme === 'dark',
    colors,
    spacing,
    radius,
    typography: shortSide === undefined ? typography : createTypography(shortSide),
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

import { env } from '@/core/config/env';

// Raw brand values per market (carried over from loktore-pro's countryTheme).
// These are the ONLY colour literals in the app; every semantic role in
// `tokens.ts` is composed from them. Add a market by extending `CountryCode`
// and `COUNTRY_PALETTES` — TypeScript forces every role to be filled.

export type CountryCode = 'BF';

export const FALLBACK_COUNTRY: CountryCode = 'BF';

export interface ColorPalette {
  primary: string;
  primaryText: string;
  primarySoft: string;
  /** Pressed / emphasised primary and brand text on light surfaces. */
  primaryStrong: string;
  background: string;
  surface: string;
  /** Segmented controls, skeletons and muted panels. */
  surfaceMuted: string;
  card: string;
  border: string;
  borderSubtle: string;
  /** Checkbox outlines and other controls that need more contrast than `border`. */
  borderStrong: string;
  text: string;
  /** Long-form body copy, one step softer than `text`. */
  textBody: string;
  textMuted: string;
  textSubtle: string;
  success: string;
  successSurface: string;
  info: string;
  infoSurface: string;
  infoBorder: string;
  warning: string;
  warningSurface: string;
  /** Single warm accent (badges, highlights). */
  accent: string;
  danger: string;
  dangerSurface: string;
  dangerBorder: string;
  overlay: string;
  /** Deep brand panel (drawer header, gradient anchor). */
  brandDeep: string;
  brandBright: string;
  /** Text and fills drawn on top of brand panels. */
  onBrand: string;
  onBrandMuted: string;
  onBrandSurface: string;
  onBrandSurfaceSelected: string;
  /** Floating glass tab bar. */
  glassFill: string;
  tabSelected: string;
  tabIdle: string;
  glassBorder: string;
  glassActive: string;
  shadow: string;
  /** Four-stop brand gradient (onboarding, OTP focus ring). */
  brandGradient: readonly [string, string, string, string];
}

/**
 * Burkina Faso. Doctolib-style "denim" blue system: calm medical blue for
 * actions, Prussian navy for brand panels, blue-tinted off-white backgrounds and
 * one warm amber accent. Success and selected states deliberately stay in the
 * blue brand family in this market — no green appears in its UI — so success is
 * always paired with a text label or check icon, never colour alone.
 *
 * `textMuted`/`textSubtle` are one step darker than the original brand greys so
 * secondary text meets WCAG AA (4.5:1) on every light surface.
 */
const BF_LIGHT: ColorPalette = {
  primary: '#107ACC',
  primaryText: '#FFFFFF',
  primarySoft: '#EAF3FC',
  primaryStrong: '#00589E',
  background: '#F1F7FE',
  surface: '#FFFFFF',
  surfaceMuted: '#E4EFFA',
  card: '#FFFFFF',
  border: '#D5E3F0',
  borderSubtle: '#E3EDF7',
  borderStrong: '#B9CCDD',
  text: '#0B2239',
  textBody: '#3C5468',
  textMuted: '#4F6477',
  textSubtle: '#5C7183',
  success: '#107ACC',
  successSurface: '#EAF3FC',
  info: '#107ACC',
  infoSurface: '#EAF3FC',
  infoBorder: '#B8D3EE',
  warning: '#8A6300',
  warningSurface: '#FFF6DC',
  accent: '#F5B400',
  danger: '#B0211A',
  dangerSurface: '#FFF3F2',
  dangerBorder: '#F0A9A3',
  overlay: 'rgba(11,34,57,0.45)',
  brandDeep: '#00264C',
  brandBright: '#2E9BE0',
  onBrand: '#FFFFFF',
  onBrandMuted: 'rgba(255,255,255,0.72)',
  onBrandSurface: 'rgba(255,255,255,0.14)',
  onBrandSurfaceSelected: 'rgba(255,255,255,0.22)',
  tabSelected: '#0B4977',
  tabIdle: '#314F65',
  glassFill: 'rgba(255,255,255,0.01)',
  glassBorder: 'rgba(255,255,255,0.55)',
  glassActive: 'rgba(17,84,127,0.10)',
  shadow: '#00264C',
  brandGradient: ['#00264C', '#00589E', '#107ACC', '#2E9BE0'],
};

/**
 * Dark counterpart: navy surfaces derived from the brand's Prussian anchor,
 * with a lighter denim for actions so it keeps AA contrast on dark cards.
 */
const BF_DARK: ColorPalette = {
  primary: '#5AAEEB',
  primaryText: '#00264C',
  primarySoft: '#12314F',
  primaryStrong: '#8CC7F2',
  background: '#0A1726',
  surface: '#172C45',
  surfaceMuted: '#1B3350',
  card: '#11233A',
  border: '#2A4461',
  borderSubtle: '#1E3550',
  borderStrong: '#3A587A',
  text: '#EAF2FA',
  textBody: '#C3D3E2',
  textMuted: '#9DB2C5',
  textSubtle: '#8499AC',
  success: '#5AAEEB',
  successSurface: '#12314F',
  info: '#5AAEEB',
  infoSurface: '#12314F',
  infoBorder: '#2E5A85',
  warning: '#F5C542',
  warningSurface: '#3A2E0A',
  accent: '#F5B400',
  danger: '#FF8A80',
  dangerSurface: '#3A1414',
  dangerBorder: '#8C3A34',
  overlay: 'rgba(0,0,0,0.6)',
  brandDeep: '#00264C',
  brandBright: '#2E9BE0',
  onBrand: '#FFFFFF',
  onBrandMuted: 'rgba(255,255,255,0.72)',
  onBrandSurface: 'rgba(255,255,255,0.14)',
  onBrandSurfaceSelected: 'rgba(255,255,255,0.22)',
  tabSelected: '#8BCBFF',
  tabIdle: '#C8D9E8',
  glassFill: 'rgba(17,35,58,0.01)',
  glassBorder: 'rgba(255,255,255,0.18)',
  glassActive: 'rgba(90,174,235,0.18)',
  shadow: '#000000',
  brandGradient: ['#00264C', '#00589E', '#107ACC', '#2E9BE0'],
};

export const COUNTRY_PALETTES: Record<CountryCode, { light: ColorPalette; dark: ColorPalette }> = {
  BF: { light: BF_LIGHT, dark: BF_DARK },
};

export const resolveCountry = (raw: string): CountryCode => {
  const code = raw.trim().toUpperCase();
  if (code in COUNTRY_PALETTES) {
    return code as CountryCode;
  }
  if (code && __DEV__) {
    console.warn(`[theme] Unknown EXPO_PUBLIC_APP_COUNTRY "${raw}" — using ${FALLBACK_COUNTRY}.`);
  }
  return FALLBACK_COUNTRY;
};

export const ACTIVE_COUNTRY: CountryCode = resolveCountry(env.appCountry);

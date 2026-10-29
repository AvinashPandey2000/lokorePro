import type { SupportedLanguage } from './index';

export interface LanguageMeta {
  /** The language naming itself, independent of the active UI language. */
  nativeName: string;
  /** Region whose flag stands for this locale (ISO 3166-1 alpha-2). */
  region: string;
  /** Emoji flag; the same rendering path as the country dial picker. */
  flag: string;
}

/** Builds a regional-indicator emoji flag from an ISO 3166-1 alpha-2 code ('' if invalid). */
export const flagForRegion = (region: string): string => {
  const code = region.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  const base = 0x1f1e6 - 'A'.charCodeAt(0);
  return String.fromCodePoint(base + code.charCodeAt(0), base + code.charCodeAt(1));
};

const language = (nativeName: string, region: string): LanguageMeta => ({ nativeName, region, flag: flagForRegion(region) });

// A flag stands for a country, not a language, so each entry names the region
// it represents. French uses France's flag (the UI uses standard French), not
// Burkina Faso's: the BF flag would label the country, not the language.
// English ships as region-less `en`; the UK flag is the conventional stand-in
// until a regional variant (en-US, en-GB) is introduced.
export const LANGUAGE_META: Record<SupportedLanguage, LanguageMeta> = {
  fr: language('Français', 'FR'),
  en: language('English', 'GB'),
};

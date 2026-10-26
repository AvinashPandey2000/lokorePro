import { getLocales } from 'expo-localization';
import i18next, { changeLanguage as changeI18nLanguage, init, t as translate, use as registerI18nPlugin } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './translations/en.json';
import fr from './translations/fr.json';

// This app ships to Burkina Faso, where French is the official language — so
// French is the primary locale, not a later addition. English stays the
// fallback because a missing French key must degrade to readable text, never to
// a raw key on screen. Never hardcode a user-facing string: use `t()`.

export const SUPPORTED_LANGUAGES = ['fr', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = 'fr';

export const isSupportedLanguage = (value: unknown): value is SupportedLanguage =>
  value === 'fr' || value === 'en';

/** The device's preferred supported language, or French. Never throws. */
export const getDeviceLanguage = (): SupportedLanguage => {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase();
    return isSupportedLanguage(code) ? code : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
};

// `initAsync: false` makes init synchronous, so a `t()` call at module scope
// already has resources.
registerI18nPlugin(initReactI18next);
void init({
  resources: {
    en: { translation: en },
    fr: { translation: fr },
  },
  lng: getDeviceLanguage(),
  fallbackLng: 'en',
  initAsync: false,
  // RN's <Text> does not parse HTML, so escaping would show a literal "&amp;".
  interpolation: { escapeValue: false },
  returnNull: false,
});

/**
 * Translate outside React. Falls back to the last dotted key segment rather than
 * the raw key, so an untranslated string still reads as words.
 */
export const t = (key: string, params?: Record<string, unknown>): string => {
  const value = translate(key, { ...params, defaultValue: key.split('.').pop() ?? key });
  return typeof value === 'string' ? value : key;
};

export const changeLanguage = async (language: SupportedLanguage): Promise<void> => {
  await changeI18nLanguage(language);
};

export const getCurrentLanguage = (): SupportedLanguage =>
  isSupportedLanguage(i18next.language) ? i18next.language : DEFAULT_LANGUAGE;

export { i18next };

/**
 * The mobile design ships many strings as `[fr, en]` pairs (mock data and
 * backend-provided labels); `useLocale().pick` resolves one.
 */
export type LocalePair = readonly [string, string];

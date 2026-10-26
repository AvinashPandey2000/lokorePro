import { useTranslation } from 'react-i18next';

import { useAppDispatch } from '../store/hooks';
import { languageChanged } from '../store/preferencesSlice';
import { changeLanguage, isSupportedLanguage } from './index';
import type { LocalePair, SupportedLanguage } from './index';

export interface UseLocaleResult {
  lang: SupportedLanguage;
  t: ReturnType<typeof useTranslation>['t'];
  /** Resolves one `[fr, en]` pair for the active language. */
  pick: (pair: LocalePair) => string;
  /** Switches the app language now and persists the choice. */
  setLang: (next: SupportedLanguage) => void;
  toggleLang: () => void;
}

export const useLocale = (): UseLocaleResult => {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const lang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'fr';

  const setLang = (next: SupportedLanguage) => {
    dispatch(languageChanged(next));
    void changeLanguage(next);
  };

  return {
    lang,
    t,
    pick: (pair) => (lang === 'fr' ? pair[0] : pair[1]),
    setLang,
    toggleLang: () => setLang(lang === 'fr' ? 'en' : 'fr'),
  };
};

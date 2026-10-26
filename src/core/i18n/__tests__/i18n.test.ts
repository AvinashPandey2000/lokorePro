import en from '../translations/en.json';
import fr from '../translations/fr.json';
import { changeLanguage, getCurrentLanguage, getDeviceLanguage, isSupportedLanguage, t } from '../index';

const flatten = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([key, nested]) =>
    typeof nested === 'object' && nested !== null ? flatten(nested, `${prefix}${key}.`) : [`${prefix}${key}`],
  );

describe('i18n', () => {
  it('ships every key in both languages', () => {
    expect(flatten(fr).sort()).toEqual(flatten(en).sort());
  });

  it('defaults to the device language (French in Burkina Faso)', () => {
    expect(getDeviceLanguage()).toBe('fr');
  });

  it('translates, pluralises and switches language', async () => {
    await changeLanguage('en');
    expect(getCurrentLanguage()).toBe('en');
    expect(t('patients.visitCount', { count: 1 })).toBe('1 visit');
    expect(t('patients.visitCount', { count: 3 })).toBe('3 visits');
    await changeLanguage('fr');
    expect(t('patients.visitCount', { count: 3 })).toBe('3 visites');
  });

  it('falls back to readable words for a missing key', () => {
    expect(t('errors.someMissingKey')).toBe('someMissingKey');
  });

  it('validates language codes', () => {
    expect(isSupportedLanguage('fr')).toBe(true);
    expect(isSupportedLanguage('de')).toBe(false);
  });
});

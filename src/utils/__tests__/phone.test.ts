import { formatPhoneInput, phoneDigits, phonePlaceholder, toInternationalPhone, validatePhoneForCountry } from '../phone';

describe('phone rules', () => {
  it('formats Burkina Faso numbers in pairs and caps them at 8 digits', () => {
    expect(formatPhoneInput('7012345699', 'BF')).toBe('70 12 34 56');
  });

  it('caps other countries at the E.164 limit', () => {
    expect(formatPhoneInput('12345678901234567', 'FR')).toHaveLength(15);
  });

  it('validates against the selected country', () => {
    expect(validatePhoneForCountry('', 'BF')).toEqual({ key: 'validation.phoneRequired' });
    expect(validatePhoneForCountry('70 12 34', 'BF')).toEqual({
      key: 'validation.phoneFixed',
      params: { country: 'Burkina Faso', digits: 8 },
    });
    expect(validatePhoneForCountry('70 12 34 56', 'BF')).toBeNull();
    expect(validatePhoneForCountry('123', 'FR')).toEqual({ key: 'validation.phoneRange', params: { min: 6, max: 15 } });
  });

  it('composes the international number for the API', () => {
    expect(toInternationalPhone('BF', '70 12 34 56')).toBe('+22670123456');
    expect(phoneDigits('+226 70-12')).toBe('2267012');
  });

  it('only suggests a placeholder where a real sample exists', () => {
    expect(phonePlaceholder('BF')).toBe('70 12 34 56');
    expect(phonePlaceholder('US')).toBeNull();
  });
});

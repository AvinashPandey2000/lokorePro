import {
  normalizeEmail,
  validateBirthDate,
  validateConfirmPassword,
  validateDigitsOnly,
  validateEmail,
  validateFileSize,
  validateFileType,
  validateLength,
  validateName,
  validateOtp,
  validatePassword,
  validateRequired,
  validateUrl,
} from '../validators';

describe('validators', () => {
  it('validates and normalises email', () => {
    expect(validateEmail('')).toEqual({ key: 'validation.emailRequired' });
    expect(validateEmail('nope')).toEqual({ key: 'validation.emailInvalid' });
    expect(validateEmail('  a@b.co ')).toBeNull();
    expect(normalizeEmail('  A.Khalil@Loktore.PRO ')).toBe('a.khalil@loktore.pro');
  });

  it('requires 8+ characters with letters and digits (message matches the rule)', () => {
    expect(validatePassword('')).toEqual({ key: 'validation.passwordRequired' });
    expect(validatePassword('abc123')).toEqual({ key: 'validation.passwordWeak', params: { min: 8 } });
    expect(validatePassword('abcdefgh')).not.toBeNull();
    expect(validatePassword('abcd1234')).toBeNull();
  });

  it('checks confirmation', () => {
    expect(validateConfirmPassword('abcd1234', '')).toEqual({ key: 'validation.confirmRequired' });
    expect(validateConfirmPassword('abcd1234', 'abcd12345')).toEqual({ key: 'validation.passwordMismatch' });
    expect(validateConfirmPassword('abcd1234', 'abcd1234')).toBeNull();
  });

  it('accepts accented and compound names', () => {
    expect(validateName('Aïcha')).toBeNull();
    expect(validateName("N'Diaye-Traoré")).toBeNull();
    expect(validateName('A')).toEqual({ key: 'validation.nameInvalid' });
    expect(validateName('  ')).toEqual({ key: 'validation.nameRequired' });
  });

  it('enforces the minimum age against an injected date', () => {
    const today = new Date(2026, 7, 3);
    expect(validateBirthDate('', today)).toEqual({ key: 'validation.dobRequired' });
    expect(validateBirthDate('2010-01-01', today)).toEqual({ key: 'validation.dobTooYoung', params: { min: 18 } });
    // Turns 18 tomorrow → still too young today.
    expect(validateBirthDate('2008-08-04', today)).not.toBeNull();
    expect(validateBirthDate('2008-08-03', today)).toBeNull();
    expect(validateBirthDate('garbage', today)).toEqual({ key: 'validation.dobInvalid' });
  });

  it('only allows http(s) URLs', () => {
    expect(validateUrl('https://loktore.com/terms')).toBeNull();
    expect(validateUrl('javascript:alert(1)')).not.toBeNull();
    expect(validateUrl('http://loktore.com')).not.toBeNull();
    expect(validateUrl('file:///etc/passwd')).not.toBeNull();
  });

  it('validates files, lengths, digits and OTP codes', () => {
    for (const size of [-1, 0, NaN, Infinity, 1.25]) {
      expect(validateFileSize({ size })).not.toBeNull();
    }
    expect(validateFileSize({ size: 6 * 1024 * 1024 }, 5)).toEqual({ key: 'validation.fileTooLarge', params: { max: 5 } });
    expect(validateFileSize(null)).toEqual({ key: 'validation.fileRequired' });
    expect(validateFileType({ type: 'image/png' }, ['image/png'])).toBeNull();
    expect(validateFileType({ type: 'text/html' }, ['image/png'])).not.toBeNull();
    expect(validateLength('ab', { min: 3, max: 5 })).toEqual({ key: 'validation.tooShort', params: { min: 3 } });
    expect(validateLength('abcdef', { min: 3, max: 5 })).toEqual({ key: 'validation.tooLong', params: { max: 5 } });
    expect(validateDigitsOnly('12a')).not.toBeNull();
    expect(validateRequired('  ')).toEqual({ key: 'validation.required' });
    expect(validateOtp('', 6)).toEqual({ key: 'auth.otpCodeRequired' });
    expect(validateOtp('123', 6)).toEqual({ key: 'validation.otpLength', params: { length: 6 } });
    expect(validateOtp('123456', 6)).toBeNull();
  });
});

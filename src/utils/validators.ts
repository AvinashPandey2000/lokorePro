// Form validators. Each returns `null` when the value is valid, otherwise a
// `ValidationError` — an i18n key plus params — so the screen renders it with
// `t(error.key, error.params)` in the active language. Kept pure: no i18n
// lookup, no global state.
//
// Phone rules depend on the selected dial country, so they live in `./phone`.

import { validatePhoneForCountry } from './phone';

export interface ValidationError {
  key: string;
  params?: Record<string, string | number>;
}

export interface ValidatableFile {
  size?: number;
  type?: string;
}

const invalid = (key: string, params?: ValidationError['params']): ValidationError =>
  params ? { key, params } : { key };

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;
const pinCodeRegex = /^[1-9][0-9]{5}$/;
const nameRegex = /^[\p{L} '-]{2,30}$/u;

export const PASSWORD_MIN_LENGTH = 8;

export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export const validateEmail = (email: string): ValidationError | null => {
  const value = email.trim();
  if (!value) return invalid('validation.emailRequired');
  if (!emailRegex.test(value)) return invalid('validation.emailInvalid');
  return null;
};

/**
 * Country-agnostic check, for screens with no dial-code picker. Screens that
 * know the selected country use `validatePhoneForCountry` from `./phone`.
 */
export const validatePhoneNumber = (phone: string): ValidationError | null =>
  validatePhoneForCountry(phone, '');

export const validatePassword = (password: string): ValidationError | null => {
  if (!password) return invalid('validation.passwordRequired');
  if (!passwordRegex.test(password)) {
    return invalid('validation.passwordWeak', { min: PASSWORD_MIN_LENGTH });
  }
  return null;
};

export const validateConfirmPassword = (
  password: string,
  confirmPassword: string,
): ValidationError | null => {
  if (!confirmPassword) return invalid('validation.confirmRequired');
  if (password !== confirmPassword) return invalid('validation.passwordMismatch');
  return null;
};

/** Accepts accented letters, spaces, hyphens and apostrophes (Aïcha, N'Diaye). */
export const validateName = (name: string): ValidationError | null => {
  const value = name.trim();
  if (!value) return invalid('validation.nameRequired');
  if (!nameRegex.test(value)) return invalid('validation.nameInvalid');
  return null;
};

export const validateRequired = (value: string): ValidationError | null =>
  !value || value.trim() === '' ? invalid('validation.required') : null;

/** Minimum age is checked against `today`, so tests do not depend on the clock. */
export const validateBirthDate = (
  isoDate: string,
  today: Date,
  minimumAge = 18,
): ValidationError | null => {
  if (!isoDate) return invalid('validation.dobRequired');
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return invalid('validation.dobInvalid');
  let age = today.getFullYear() - year;
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day);
  if (beforeBirthday) age -= 1;
  if (age < minimumAge) return invalid('validation.dobTooYoung', { min: minimumAge });
  return null;
};

export const validatePinCode = (pin: string): ValidationError | null => {
  if (!pin) return invalid('validation.pinRequired');
  if (!pinCodeRegex.test(pin)) return invalid('validation.pinInvalid');
  return null;
};

export const validateAddress = (address: string): ValidationError | null => {
  if (!address) return invalid('validation.addressRequired');
  if (address.trim().length < 10) return invalid('validation.addressShort', { min: 10 });
  return null;
};

export const validateGender = (gender: string): ValidationError | null =>
  gender ? null : invalid('validation.genderRequired');

/**
 * Checks the protocol, not just "did it parse": `URL` accepts `javascript:` and
 * `data:`, and these URLs are handed to the WebView screen.
 */
export const validateUrl = (url: string): ValidationError | null => {
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/[^\s/?#]+/.exec(url.trim());
  const scheme = match?.[1]?.toLowerCase();
  return scheme === 'https' ? null : invalid('validation.urlInvalid');
};

export const validateFileSize = (
  file: ValidatableFile | null | undefined,
  maxMb = 5,
): ValidationError | null => {
  if (!file?.size || !Number.isSafeInteger(file.size) || file.size < 0) return invalid('validation.fileRequired');
  if (file.size / (1024 * 1024) > maxMb) return invalid('validation.fileTooLarge', { max: maxMb });
  return null;
};

export const validateFileType = (
  file: ValidatableFile | null | undefined,
  allowedTypes: readonly string[],
): ValidationError | null => {
  if (!file || !file.type) return invalid('validation.fileRequired');
  if (!allowedTypes.includes(file.type)) {
    return invalid('validation.fileType', { types: allowedTypes.join(', ') });
  }
  return null;
};

export const validateLength = (
  value: string,
  { min, max }: { min: number; max: number },
): ValidationError | null => {
  if (!value) return invalid('validation.required');
  if (value.length < min) return invalid('validation.tooShort', { min });
  if (value.length > max) return invalid('validation.tooLong', { max });
  return null;
};

export const validateDigitsOnly = (value: string): ValidationError | null => {
  if (!value) return invalid('validation.required');
  if (!/^\d+$/.test(value)) return invalid('validation.digitsOnly');
  return null;
};

export const validateOtp = (code: string, length: number): ValidationError | null => {
  if (!code) return invalid('auth.otpCodeRequired');
  if (!new RegExp(`^\\d{${length}}$`).test(code)) return invalid('validation.otpLength', { length });
  return null;
};

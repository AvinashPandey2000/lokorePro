// Phone number rules.
// Single source of truth for how a phone number is typed, displayed and
// validated against the selected dial country.
//
// This rule used to be copy-pasted: Login and SignUpAccount each carried their
// own Burkina Faso branch (with different wording), while `validators` carried
// a third, hard-coded 10-digit rule that ForgotPassword used — which rejected
// every valid 8-digit BF number, the app's default market.

import { DEFAULT_DIAL_CODE, DIAL_COUNTRIES } from '@/data/countries';

import type { ValidationError } from './validators';

/** E.164 caps national numbers at 15 digits; nothing real is under 6. */
const MIN_DIGITS = 6;
const MAX_DIGITS = 15;

/**
 * Countries whose national number has one fixed length.
 *
 * Deliberately sparse: only BF is specified by the v2 web app, and inventing
 * lengths for the rest would reject numbers that are actually valid. Anything
 * absent here is checked against the permissive E.164 range instead.
 */
const FIXED_DIGIT_LENGTHS: Record<string, number> = {
  BF: 8,
};

/** Sample numbers shown as input placeholders, where we have a real one. */
const PLACEHOLDERS: Record<string, string> = {
  BF: '70 12 34 56',
  IN: '98765 43210',
};

/** Strips everything that is not a digit. */
export const phoneDigits = (value: string): string => value.replace(/\D/g, '');

const countryName = (code: string): string =>
  DIAL_COUNTRIES.find(c => c.code === code)?.name ?? 'international';

/**
 * Formats as the user types: fixed-length countries are grouped in pairs for
 * readability (`70 12 34 56`), the rest are just capped at the E.164 limit.
 */
export const formatPhoneInput = (value: string, code: string): string => {
  const digits = phoneDigits(value);
  const fixed = FIXED_DIGIT_LENGTHS[code];

  if (fixed) {
    return (digits.slice(0, fixed).match(/.{1,2}/g) ?? []).join(' ');
  }

  return digits.slice(0, MAX_DIGITS);
};

/** The example number for a country, or null so the caller shows its own label. */
export const phonePlaceholder = (code: string): string | null => PLACEHOLDERS[code] ?? null;

/** Validates against the selected country. `null` when valid. */
export const validatePhoneForCountry = (value: string, code: string): ValidationError | null => {
  const digits = phoneDigits(value);
  if (!digits) {
    return { key: 'validation.phoneRequired' };
  }

  const fixed = FIXED_DIGIT_LENGTHS[code];
  if (fixed && digits.length !== fixed) {
    return { key: 'validation.phoneFixed', params: { country: countryName(code), digits: fixed } };
  }

  if (digits.length < MIN_DIGITS || digits.length > MAX_DIGITS) {
    return { key: 'validation.phoneRange', params: { min: MIN_DIGITS, max: MAX_DIGITS } };
  }

  return null;
};

/**
 * Composes the dial prefix and the typed number into a single E.164-ish
 * string for the API, e.g. `('BF', '70 12 34 56')` → `'+22670123456'`.
 */
export const toInternationalPhone = (code: string, value: string): string => {
  const dial = DIAL_COUNTRIES.find(c => c.code === code)?.dial ?? '';
  return `${dial}${phoneDigits(value)}`;
};

export { DEFAULT_DIAL_CODE };

import { isAppError } from '@/core/api/appError';

export const PROVIDER_PASSWORD_MIN = 12;

export function providerPasswordRules(password: string) {
  return {
    length: password.length >= PROVIDER_PASSWORD_MIN && !/[\r\n\u2028\u2029]/.test(password),
    letter: /[a-z]/.test(password) && /[A-Z]/.test(password),
    digit: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
}

export function validProviderPassword(password: string): boolean {
  return Object.values(providerPasswordRules(password)).every(Boolean);
}

export function registrationErrorKey(error: unknown): string {
  if (!isAppError(error)) return 'registration.failed';
  if (error.kind === 'rateLimited' || error.status === 429) return 'errors.rateLimited';
  if (error.isConnectivity) return 'errors.' + error.kind;
  switch (error.code) {
    case 'DUPLICATE_EMAIL':
      return 'registration.duplicate';
    case 'INVALID_PROVIDER_TYPE':
    case 'PROVIDER_TYPE_NOT_FOUND':
      return 'registration.invalidType';
    case 'PROVIDER_TYPE_INACTIVE':
      return 'registration.inactiveType';
    case 'VALIDATION_ERROR':
      return 'registration.invalid';
    default:
      if (error.kind === 'validation') return 'registration.invalid';
      return error.kind === 'server' ? 'errors.server' : 'registration.failed';
  }
}

export type VerificationDelivery = 'sent' | 'failed' | 'unknown';

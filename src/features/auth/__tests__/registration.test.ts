import { AppError } from '@/core/api/appError';

import { registrationErrorKey, validProviderPassword } from '../registration';

it.each([
  ['Short1!', false],
  ['test-example-1', false],
  ['TEST-EXAMPLE-1', false],
  ['TestExample123', false],
  ['Test-example', false],
  ['Test-Example1\n', false],
  ['Test-Exampl1', true],
])('validates provider password case %#', (value, expected) => {
  expect(validProviderPassword(value)).toBe(expected);
});

it.each([
  ['DUPLICATE_EMAIL', 'registration.duplicate'],
  ['PROVIDER_TYPE_INACTIVE', 'registration.inactiveType'],
  ['PROVIDER_TYPE_NOT_FOUND', 'registration.invalidType'],
  ['INVALID_PROVIDER_TYPE', 'registration.invalidType'],
  ['VALIDATION_ERROR', 'registration.invalid'],
])('maps %s without displaying the server message', (code, expected) => {
  expect(registrationErrorKey(new AppError({ kind: 'validation', code, message: 'internal' }))).toBe(expected);
});

it.each([
  ['rateLimited', 'errors.rateLimited'],
  ['network', 'errors.network'],
  ['timeout', 'errors.timeout'],
  ['validation', 'registration.invalid'],
  ['server', 'errors.server'],
  ['unknown', 'registration.failed'],
] as const)('reports %s safely', (kind, expected) => {
  expect(registrationErrorKey(new AppError({ kind, message: 'internal' }))).toBe(expected);
});

it('uses a safe fallback for unexpected errors', () => {
  expect(registrationErrorKey(new Error('internal'))).toBe('registration.failed');
});

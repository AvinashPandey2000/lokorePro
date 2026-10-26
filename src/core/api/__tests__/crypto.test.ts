import { decodeResponseBody, decryptResponse, isEncryptedPayload } from '../crypto';

// Real 401 body captured from POST /loktore-identity/api/v2/auth/login.
const REAL_401 =
  'U2FsdGVkX18bYeHAKxazZsQVPMqKHcPyc6FmKG9gV5xes4aJzEkiPU/NRWaGdDpfbDgfj6Pg0KgYfdYqvF+wQfJNxTpxReR1h8LyTLiETck3CjPdflz+yvfSipxhjJksdg4ZoMhS74wTCPb8lVT5Jg==';

describe('core/api/crypto', () => {
  it('detects an encrypted payload', () => {
    expect(isEncryptedPayload(REAL_401)).toBe(true);
    expect(isEncryptedPayload('{"a":1}')).toBe(false);
    expect(isEncryptedPayload(42)).toBe(false);
  });

  it('decrypts a real gateway response', () => {
    expect(decodeResponseBody(REAL_401)).toEqual({
      status: false,
      body: null,
      message: 'Invalid credentials',
      errorCode: 'INVALID_CREDENTIALS',
    });
  });

  it('passes through plain JSON, objects and non-JSON text', () => {
    expect(decodeResponseBody('{"status":true}')).toEqual({ status: true });
    expect(decodeResponseBody({ status: true })).toEqual({ status: true });
    expect(decodeResponseBody('connected to gateway')).toBe('connected to gateway');
    expect(decodeResponseBody('')).toBe('');
  });

  it('rejects a wrong passphrase instead of returning garbage', () => {
    expect(() => decryptResponse(REAL_401, 'wrong-secret')).toThrow();
  });

  it('rejects a missing passphrase and a truncated envelope', () => {
    expect(() => decryptResponse(REAL_401, '')).toThrow('CRYPTO_SECRET is not configured');
    expect(() => decryptResponse('U2FsdGVkX18=')).toThrow();
  });
});

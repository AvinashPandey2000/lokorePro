//===< RESPONSE DECRYPTION >===//
// The gateway AES-encrypts every response body — success and error alike — and
// sends it as a JSON-encoded string:
//
//     "U2FsdGVkX18bYeHAKxazZsQVPMqKHcPyc6Fm…"
//
// That is CryptoJS's passphrase mode, i.e. the OpenSSL "Salted__" envelope:
//
//     base64( "Salted__"(8) ++ salt(8) ++ AES-256-CBC ciphertext )
//
// with key + IV derived from the passphrase and salt via OpenSSL
// `EVP_BytesToKey` (MD5, one iteration). The loktore-frontend-v2 Angular app
// does the same thing in `core/http/crypto.interceptor.ts` via
// `CryptoJS.AES.decrypt(body, secret)`; this is the same scheme rebuilt on the
// audited `@noble` primitives so the unmaintained `crypto-js` port stays out of
// this app.
//
// Like `session.ts` and `appError.ts` this is a deliberate leaf module — it
// imports nothing from the app beyond the typed env wrapper, so the interceptors
// can use it without reopening the api → store cycle.
import { cbc } from '@noble/ciphers/aes.js';
import { md5 } from '@noble/hashes/legacy.js';
import { env } from '../config/env';

/** "Salted__" magic prefix OpenSSL/CryptoJS prepend to passphrase-mode output. */
const SALT_MAGIC = 'Salted__';
const SALT_LENGTH = 8;
const KEY_LENGTH = 32; // AES-256
const IV_LENGTH = 16;

const utf8ToBytes = (value: string): Uint8Array => {
  const out: number[] = [];
  for (let i = 0; i < value.length; i++) {
    let code = value.charCodeAt(i);
    // Combine a surrogate pair into a single code point.
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      out.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return Uint8Array.from(out);
};

const B64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const B64_LOOKUP: Record<string, number> = {};
for (let i = 0; i < B64_ALPHABET.length; i++) {
  B64_LOOKUP[B64_ALPHABET.charAt(i)] = i;
}

// Hermes has no `atob`, and pulling in the Node `Buffer` shim for one decode is
// heavier than the ~20 lines it replaces.
const base64ToBytes = (input: string): Uint8Array => {
  const clean = input.replace(/[\r\n\s]/g, '');
  const padIndex = clean.indexOf('=');
  const unpadded = padIndex === -1 ? clean : clean.slice(0, padIndex);
  const out = new Uint8Array(Math.floor((unpadded.length * 6) / 8));

  let buffer = 0;
  let bits = 0;
  let outIndex = 0;
  for (let i = 0; i < unpadded.length; i++) {
    const value = B64_LOOKUP[unpadded.charAt(i)];
    if (value === undefined) {
      throw new Error('Invalid base64 in encrypted response');
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[outIndex++] = (buffer >> bits) & 0xff;
    }
  }
  return out;
};

const bytesToUtf8 = (bytes: Uint8Array): string => {
  let result = '';
  for (let i = 0; i < bytes.length; ) {
    // `?? 0` only satisfies `noUncheckedIndexedAccess` — `i` is bounded by
    // the loop condition, so the index is always in range.
    const byte = bytes[i] ?? 0;
    let code: number;
    let size: number;
    if (byte < 0x80) {
      code = byte;
      size = 1;
    } else if ((byte & 0xe0) === 0xc0) {
      code = byte & 0x1f;
      size = 2;
    } else if ((byte & 0xf0) === 0xe0) {
      code = byte & 0x0f;
      size = 3;
    } else {
      code = byte & 0x07;
      size = 4;
    }
    for (let j = 1; j < size; j++) {
      code = (code << 6) | ((bytes[i + j] ?? 0) & 0x3f);
    }
    if (code > 0xffff) {
      code -= 0x10000;
      result += String.fromCharCode(
        0xd800 + (code >> 10),
        0xdc00 + (code & 0x3ff),
      );
    } else {
      result += String.fromCharCode(code);
    }
    i += size;
  }
  return result;
};

/**
 * OpenSSL `EVP_BytesToKey` (MD5, 1 iteration) — derive `KEY_LENGTH + IV_LENGTH`
 * bytes from the passphrase + salt, matching CryptoJS's default KDF.
 */
const deriveKeyAndIv = (
  passphrase: Uint8Array,
  salt: Uint8Array,
): { key: Uint8Array; iv: Uint8Array } => {
  const target = KEY_LENGTH + IV_LENGTH;
  const derived = new Uint8Array(target);
  let derivedLength = 0;
  let block = new Uint8Array(0);

  while (derivedLength < target) {
    const input = new Uint8Array(
      block.length + passphrase.length + salt.length,
    );
    input.set(block, 0);
    input.set(passphrase, block.length);
    input.set(salt, block.length + passphrase.length);
    block = md5(input);
    const take = Math.min(block.length, target - derivedLength);
    derived.set(block.subarray(0, take), derivedLength);
    derivedLength += take;
  }

  return {
    key: derived.subarray(0, KEY_LENGTH),
    iv: derived.subarray(KEY_LENGTH, KEY_LENGTH + IV_LENGTH),
  };
};

/** True when `value` looks like a CryptoJS passphrase-mode payload. */
export const isEncryptedPayload = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('U2FsdGVk');

/**
 * Decrypt a CryptoJS passphrase-mode payload and JSON-parse the result.
 *
 * @throws if the envelope is malformed, the secret is wrong, or the decrypted
 *   bytes are not valid UTF-8 JSON.
 */
export const decryptResponse = (
  payload: string,
  secret: string = env.cryptoSecret,
): unknown => {
  if (!secret) {
    throw new Error('CRYPTO_SECRET is not configured');
  }

  const raw = base64ToBytes(payload);
  const magic = utf8ToBytes(SALT_MAGIC);
  if (raw.length <= magic.length + SALT_LENGTH) {
    throw new Error('Encrypted response too short');
  }
  for (let i = 0; i < magic.length; i++) {
    if (raw[i] !== magic[i]) {
      throw new Error('Encrypted response missing OpenSSL salt header');
    }
  }

  const salt = raw.subarray(magic.length, magic.length + SALT_LENGTH);
  const ciphertext = raw.subarray(magic.length + SALT_LENGTH);

  const { key, iv } = deriveKeyAndIv(utf8ToBytes(secret), salt);
  // @noble's cbc applies/removes PKCS7 padding by default, matching CryptoJS.
  const plaintext = bytesToUtf8(cbc(key, iv).decrypt(ciphertext));
  if (!plaintext) {
    throw new Error('Decryption produced empty output');
  }
  return JSON.parse(plaintext);
};

/**
 * Best-effort decode of whatever the gateway returned.
 *
 * Encryption is a backend toggle, so all three shapes must keep working:
 * an encrypted string, a plain JSON string, and an already-parsed object. A
 * body that decodes to none of them is returned untouched rather than thrown
 * on — a decode failure must not mask the real HTTP status underneath it.
 */
export const decodeResponseBody = (data: unknown): unknown => {
  if (typeof data !== 'string' || data === '') {
    return data;
  }

  if (isEncryptedPayload(data)) {
    return decryptResponse(data);
  }

  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
};

import { rootCertificates } from 'node:tls';
import { certificatePins } from '../scripts/certificatePins';

it('reads public certificates in input order and rejects missing certificates', () => {
  const chain = rootCertificates.slice(0, 2);
  const pins = certificatePins(chain.join('\n'));
  expect(pins).toHaveLength(2);
  expect(pins[0]).toMatch(/^[A-Za-z0-9+/]{43}=$/);
  expect(pins[0]).not.toBe(pins[1]);
  expect(certificatePins(chain.reverse().join('\n'))).toEqual(pins.reverse());
  expect(() => certificatePins('empty')).toThrow('PEM');
});

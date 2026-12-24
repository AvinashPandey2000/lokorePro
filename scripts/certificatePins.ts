/// <reference types="node" />

import { createHash, X509Certificate } from 'node:crypto';

export function certificatePins(pem: string): string[] {
  const chain = pem.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);
  if (!chain) throw new Error('Expected a public certificate chain in PEM format');
  return chain.map(block => {
    const certificate = new X509Certificate(block);
    const key = certificate.publicKey.export({ type: 'spki', format: 'der' });
    return createHash('sha256').update(key).digest('base64');
  });
}

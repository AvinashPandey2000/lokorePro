import { readFileSync } from 'node:fs';
import { certificatePins } from './certificatePins.ts';

const path = process.argv[2];
if (!path) throw new Error('Supply a local public certificate chain (.pem)');
certificatePins(readFileSync(path, 'utf8')).forEach((pin, index) => {
  console.log(`Certificate ${index + 1}  sha256/${pin}`);
});

/// <reference types="node" />

import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { inlineStyles, productionConfigIssues, regressions, releaseIssues } from './qualityRules.ts';
import type { Metrics } from './qualityRules.ts';

const mode = process.argv[2];
const update = process.argv.includes('--update');
const read = (path: string): string => readFileSync(path, 'utf8');
const normalize = (path: string): string => path.split(sep).join('/');
const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).map(path => 'src/' + normalize(path))
  .filter(path => /\.(tsx?|json)$/.test(path) && !/\/(?:__tests__|test-utils)\//.test(path)).sort();
const issues: string[] = [];

function metrics(input: unknown): Metrics {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid metrics');
  const result: Metrics = {};
  for (const [file, value] of Object.entries(input)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(file);
    result[file] = value;
  }
  return result;
}

if (mode === 'coverage' || mode === 'styles') {
  const path = 'scripts/' + (mode === 'styles' ? 'inline-style' : mode) + '-baseline.json';
  const current: Metrics = {};
  if (mode === 'styles') {
    for (const file of files.filter(file => file.endsWith('.tsx'))) current[file] = inlineStyles(read(file));
  } else {
    const summary: Record<string, { lines: { pct: number } }> = JSON.parse(read('coverage/coverage-summary.json'));
    for (const file of Object.keys(summary).sort()) {
      const entry = summary[file];
      if (file !== 'total' && entry) current[normalize(relative('.', file))] = entry.lines.pct;
    }
  }
  if (!Object.keys(current).length) throw new Error('No metrics collected');
  const previous = update && !existsSync(path) ? {} : metrics(JSON.parse(read(path)));
  for (const file of Object.keys(previous)) {
    if (existsSync(file) && !(file in current)) issues.push('Missing measurement for ' + file);
  }
  if (update && !issues.length) {
    writeFileSync(path, JSON.stringify(metrics(current), null, 2) + '\n');
  } else if (!update) {
    issues.push(...regressions(previous, metrics(current), mode));
  }
  console.log(mode, Object.keys(current).length, 'files');
} else if (mode === 'bundle') {
  const dir = 'dist/ios-budget/_expo/static/js/ios/';
  const bundles = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.hbc'));
  const bytes = bundles.reduce((total, file) => total + statSync(dir + file).size, 0);
  const budget = 7_000_000;
  console.log(bytes, 'of', budget, 'iOS Hermes bytes');
  if (!bytes || bytes > budget) issues.push('Missing or oversized iOS bundle');
} else if (mode === 'release' || mode === 'production') {
  const production = mode === 'production';
  if (production) issues.push(...productionConfigIssues(process.env));
  for (const file of ['app.config.ts', ...files]) {
    for (const issue of releaseIssues(read(file), production)) issues.push(file + ' — ' + issue);
  }
} else {
  throw new Error('Expected styles, coverage, bundle, release or production');
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
}

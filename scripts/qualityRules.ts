import ts from 'typescript';

export type Metrics = Record<string, number>;

export function regressions(previous: Metrics, current: Metrics, mode: 'coverage' | 'styles'): string[] {
  const issues: string[] = [];
  for (const [file, value] of Object.entries(current)) {
    const limit = previous[file] ?? 0;
    if (mode === 'coverage' ? value < limit : value > limit) {
      issues.push(`${file} (${mode} ${limit} -> ${value})`);
    }
  }
  return issues;
}

export function inlineStyles(source: string): number {
  const tree = ts.createSourceFile('view.tsx', source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  let count = 0;
  function visit(node: ts.Node): void {
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name) && /[sS]tyle$/.test(node.name.text)
      && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression) {
      const expression = node.initializer.expression;
      if (ts.isObjectLiteralExpression(expression)
        || (ts.isArrayLiteralExpression(expression) && expression.elements.some(ts.isObjectLiteralExpression))) {
        count++;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return count;
}

export function releaseIssues(source: string, production: boolean): string[] {
  const checks: [string, RegExp][] = [
    ['test payment credential', /\b(?:pk_test_|sk_test_|tok_visa\b|pm_card_)/],
    ['sandbox payment environment', /ENVIRONMENT_TEST|GooglePayEnvironment\.Test|\btestEnv\s*:\s*true\b/],
    ['placeholder billing details', /['"](?:user_123|Jane Doe)['"]/],
    ['placeholder or temporary service', /\b(?:picsum\.photos|webhook\.site)\b/i],
    ['retired App Center SDK', /['"]appcenter(?:-\w+)?['"]/],
  ];
  if (production) checks.push(['mock backend', /(?:\/data\/mock\/|\bmockBackend\b)/]);
  return checks.filter(([, pattern]) => pattern.test(source)).map(([label]) => label);
}

export function productionConfigIssues(env: Record<string, string | undefined>): string[] {
  const issues: string[] = [];
  if (env.EXPO_PUBLIC_APP_ENV !== 'production') issues.push('Set EXPO_PUBLIC_APP_ENV to production');
  if (env.EXPO_PUBLIC_AUTH_MODE !== 'live') issues.push('Set EXPO_PUBLIC_AUTH_MODE to live');
  for (const key of ['EXPO_PUBLIC_API_BASE_URL', 'EXPO_PUBLIC_IMAGE_BASE_URL']) {
    const value = env[key] ?? '';
    if (!URL.canParse(value) || new URL(value).protocol !== 'https:') {
      issues.push(`Set an HTTPS URL for ${key}`);
    }
  }
  return issues;
}

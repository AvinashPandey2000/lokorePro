import { inlineStyles, productionConfigIssues, regressions, releaseIssues } from '../scripts/qualityRules';

describe('project quality checks', () => {
  it('compares files individually and allows improvements and removals', () => {
    const prior = { a: 65, b: 25, removed: 20 };
    expect(regressions(prior, { a: 64, b: 99 }, 'coverage')).toEqual(['a (coverage 65 -> 64)']);
    expect(regressions({ a: 2 }, { a: 1, b: 1 }, 'styles')).toEqual(['b (styles 0 -> 1)']);
    expect(regressions(prior, prior, 'coverage')).toEqual([]);
  });

  it('counts JSX style objects and arrays and ignores comments and named styles', () => {
    expect(inlineStyles(`
      // <View style={{}} />
      const el = <View style={styles.row} contentContainerStyle={{padding: 1}}>
        <Text style={[styles.base, {color: theme.label}]} />
        <View style={{ flex: 1 }} />
      </View>;
    `)).toBe(3);
  });

  it('reports categories without copying sensitive source into logs', () => {
    expect(releaseIssues('pk_test_example https://webhook.site/', false)).toEqual([
      'test payment credential', 'placeholder or temporary service',
    ]);
    expect(releaseIssues('mockBackend.read()', false)).toEqual([]);
    expect(releaseIssues('mockBackend.read()', true)).toEqual(['mock backend']);
    expect(releaseIssues("testEnv: true, id: 'user_123'", false)).toHaveLength(2);
  });

  it('requires explicit production settings and valid HTTPS endpoints', () => {
    expect(productionConfigIssues({})).toHaveLength(4);
    const env = {
      EXPO_PUBLIC_APP_ENV: 'production', EXPO_PUBLIC_AUTH_MODE: 'live',
      EXPO_PUBLIC_API_BASE_URL: 'https://api.example.org',
      EXPO_PUBLIC_IMAGE_BASE_URL: 'https://images.example.org',
    };
    expect(productionConfigIssues(env)).toEqual([]);
    expect(productionConfigIssues({ ...env, EXPO_PUBLIC_API_BASE_URL: 'http://example.org' })).toHaveLength(1);
  });
});

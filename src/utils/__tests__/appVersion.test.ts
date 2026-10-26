import { checkForUpdate, compareVersions, evaluateUpdateRequirement, getAppVersion, getBuildNumber, getStoreUrl } from '../appVersion';

describe('appVersion', () => {
  it('compares dotted versions numerically', () => {
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
    expect(compareVersions('1.10.0', '1.9.9')).toBe(1);
    expect(compareVersions('1.0.0', '1.0.1')).toBe(-1);
  });

  it('decides the update requirement from the server policy', () => {
    expect(evaluateUpdateRequirement('1.0.0', { minimumSupportedVersion: '1.1.0' })).toBe('required');
    expect(evaluateUpdateRequirement('1.1.0', { minimumSupportedVersion: '1.0.0', latestVersion: '1.2.0' })).toBe('optional');
    expect(evaluateUpdateRequirement('1.2.0', { latestVersion: '1.2.0' })).toBe('none');
  });

  it('reads the native version and never blocks startup on a failed check', async () => {
    expect(getAppVersion()).toBe('1.0.0');
    expect(getBuildNumber()).toBe('5');
    expect(await checkForUpdate(async () => ({ minimumSupportedVersion: '2.0.0' }))).toBe('required');
    expect(await checkForUpdate(async () => Promise.reject(new Error('offline')))).toBe('none');
  });

  it('builds a store URL for the running platform', () => {
    expect(getStoreUrl()).toMatch(/^https:\/\/(apps\.apple\.com|play\.google\.com)/);
  });
});

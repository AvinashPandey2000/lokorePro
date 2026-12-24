const loadEnv = () => {
  let env: typeof import('../env').env | undefined;
  jest.isolateModules(() => {
    env = require('../env').env;
  });
  if (!env) throw new Error('env did not load');
  return env;
};

describe('env', () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
  });

  it('rejects insecure service origins before requests start', () => {
    process.env.EXPO_PUBLIC_IMAGE_BASE_URL = 'http://images.example.org';
    expect(loadEnv).toThrow('HTTPS');
  });

  it('trims trailing slashes from the base URLs', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.com///';
    expect(loadEnv().apiBaseUrl).toBe('https://api.example.com');
  });

  it('treats blank optional values as absent and applies defaults', () => {
    process.env.EXPO_PUBLIC_CRYPTO_SECRET = '';
    process.env.EXPO_PUBLIC_APP_COUNTRY = '';
    const env = loadEnv();
    expect(env.cryptoSecret.length).toBeGreaterThan(0);
    expect(env.appCountry).toBe('BF');
  });

  it('parses idle minutes and disables idle logout for invalid values', () => {
    process.env.EXPO_PUBLIC_IDLE_LOGOUT_MINUTES = '5';
    expect(loadEnv().idleLogoutMinutes).toBe(5);
    process.env.EXPO_PUBLIC_IDLE_LOGOUT_MINUTES = 'abc';
    expect(loadEnv().idleLogoutMinutes).toBe(0);
  });

  it('only accepts known auth modes and environments', () => {
    process.env.EXPO_PUBLIC_AUTH_MODE = 'live';
    process.env.EXPO_PUBLIC_APP_ENV = 'staging';
    let env = loadEnv();
    expect(env.authMode).toBe('live');
    expect(env.appEnv).toBe('staging');
    process.env.EXPO_PUBLIC_AUTH_MODE = 'anything';
    process.env.EXPO_PUBLIC_APP_ENV = 'qa';
    env = loadEnv();
    expect(env.authMode).toBe('mock');
    expect(env.appEnv).toBe('production');
  });

  it('only warns in development when a required key is missing', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.EXPO_PUBLIC_API_BASE_URL = '';
    expect(loadEnv().apiBaseUrl).toBe('');
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

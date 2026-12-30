import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as RN from 'react-native';

import { changeLanguage } from '@/core/i18n';
import { clearStoredApiToken, setStoredApiToken } from '@/core/storage/secureStorage';
import { renderApp } from '@/test-utils/renderApp';

const publicRoutes = [
  'welcome',
  'choose-language',
  'onboarding',
  'login',
  'sign-up',
  'sign-up-account',
  'sign-up-complete-profile',
  'success-sign-up',
  'forgot-password',
  'otp-verification',
  'reset-password',
  'success-reset-password',
  'role-detect',
  'web-view',
];
const practiceRoutes = [
  'dashboard',
  'appointments',
  'schedule',
  'patients',
  'more',
  'appointment/a3',
  'patient/p1',
  'centers',
  'earnings',
  'invitations',
  'notifications',
  'prescriptions',
  'profile',
  'settings',
  'legacy/home',
  'legacy/feed',
  'legacy/chat',
  'legacy/reels',
  'legacy/notifications',
];

jest.setTimeout(30000);
beforeAll(async () => {
  await AsyncStorage.clear();
});
const originalWindow = RN.Dimensions.get('window');
afterEach(() => {
  jest.restoreAllMocks();
  RN.Dimensions.set({ window: originalWindow });
});

describe.each([
  { width: 320, height: 568, fontScale: 1.3, language: 'fr', scheme: 'dark' },
  { width: 375, height: 667, fontScale: 1, language: 'fr', scheme: 'light' },
  { width: 390, height: 844, fontScale: 1, language: 'en', scheme: 'light' },
  { width: 402, height: 874, fontScale: 1, language: 'en', scheme: 'light' },
  { width: 844, height: 390, fontScale: 1, language: 'en', scheme: 'dark' },
  { width: 430, height: 932, fontScale: 1, language: 'en', scheme: 'light' },
  { width: 1024, height: 1366, fontScale: 1.15, language: 'fr', scheme: 'light' },
] as const)('$width pt / $language / $scheme', ({ width, height, fontScale, language, scheme }) => {
  beforeEach(async () => {
    RN.Dimensions.set({ window: { width, height, fontScale, scale: 2 } });
    jest.spyOn(RN, 'useColorScheme').mockReturnValue(scheme);
    await changeLanguage(language);
  });

  it.each([...publicRoutes, ...practiceRoutes])('renders /%s with its navigation controls', async path => {
    if (practiceRoutes.includes(path)) await setStoredApiToken('test-session');
    else await clearStoredApiToken();
    const app = await renderApp('/' + path);
    // A direct link without a profile draft must return to the profile step.
    const destination = path === 'sign-up-account' ? 'sign-up-complete-profile' : path;
    await waitFor(() => expect(app.getPathname()).toBe('/' + destination));
    await waitFor(() => expect(screen.getAllByRole('button').length).toBeGreaterThan(0));
    expect(screen.queryByText(/Something went wrong|Une erreur est survenue/)).toBeNull();
  });
});

it('finds a patient from home and clears an empty search', async () => {
  await changeLanguage('en');
  await setStoredApiToken('sample');
  const app = await renderApp('/dashboard');
  const input = await screen.findByLabelText('Search patients or appointments');
  await fireEvent.changeText(input, 'nonexistent');
  expect(await screen.findByText('No results for this search.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Clear search'));
  expect(input.props.value).toBe('');
  await fireEvent.changeText(input, 'yasmine');
  await fireEvent.press(screen.getByRole('button', { name: 'Yasmine Alami, Patients' }));
  await waitFor(() => expect(app.getPathname()).toBe('/patient/p1'));
});

it('returns home from a legacy screen', async () => {
  await changeLanguage('en');
  await setStoredApiToken('sample');
  const app = await renderApp('/legacy/feed');
  await fireEvent.press(await screen.findByRole('button', { name: 'Home' }));
  await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
});

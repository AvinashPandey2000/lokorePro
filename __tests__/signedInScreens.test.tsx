import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { changeLanguage } from '@/core/i18n';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { renderApp } from '@/test-utils/renderApp';

// Every signed-in route renders its real content (no error boundary fallback),
// and the guards keep a signed-in user out of the auth screens.

jest.setTimeout(30_000);

const SCREENS: [path: string, expectedText: RegExp][] = [
  ['/dashboard', /Needs your attention/],
  ['/appointments', /Yasmine Alami/],
  ['/schedule', /Quick actions/],
  ['/patients', /Karim Sefiani/],
  ['/more', /Earlier screens/],
  ['/appointment/a3', /Fatou Diallo/],
  ['/patient/p1', /Penicillin/],
  ['/prescriptions', /My prescriptions/],
  ['/notifications', /New online appointment/],
  ['/centers', /Cabinet Soleil/],
  ['/invitations', /Polyclinique du Parc/],
  ['/profile', /Professional details/],
  ['/earnings', /Recent consultations/],
  ['/settings', /Delegation/],
  ['/legacy/home', /not available yet/],
];

describe('signed-in app', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await changeLanguage('en');
    // A stored token restores the session on launch.
    await setStoredApiToken('test-token');
  });

  it.each(SCREENS)('renders %s', async (path, expectedText) => {
    const app = await renderApp(path);
    await waitFor(() => expect(app.getPathname()).toBe(path));
    expect(await screen.findByText(expectedText)).toBeOnTheScreen();
    expect(screen.queryByText('Something went wrong')).toBeNull();
  });

  it('presents appointment facts as labelled rows a screen reader can read', async () => {
    const app = await renderApp('/appointment/a3');
    await waitFor(() => expect(app.getPathname()).toBe('/appointment/a3'));
    expect(await screen.findByLabelText(/^Time: /)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Practitioner: /)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Price: /)).toBeOnTheScreen();
  });

  it('keeps the seven-day appointment view scrollable', async () => {
    const app = await renderApp('/appointments');
    await waitFor(() => expect(app.getPathname()).toBe('/appointments'));
    fireEvent.press(await screen.findByRole('tab', { name: 'Week' }));
    expect((await screen.findByTestId('appointments-week-scroll')).props.horizontal).toBe(true);
  });

  it('lists the whole week, Monday to Sunday, on the schedule', async () => {
    const app = await renderApp('/schedule');
    await waitFor(() => expect(app.getPathname()).toBe('/schedule'));
    expect(await screen.findByTestId('schedule-day-list')).toBeOnTheScreen();
    for (const day of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']) {
      expect(screen.getByTestId(`schedule-day-${day}`)).toBeOnTheScreen();
    }
    expect(screen.getAllByText('No slots').length).toBeGreaterThan(0);
  });

  it('keeps a signed-in user out of the sign-in screen', async () => {
    const app = await renderApp('/login');
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
  });

  it('opens a missing record with an error state, not a crash', async () => {
    const app = await renderApp('/appointment/zzz');
    await waitFor(() => expect(app.getPathname()).toBe('/appointment/zzz'));
    expect(await screen.findByText('This item is no longer available.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });
});

import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import * as ScreenCapture from 'expo-screen-capture';
import { Platform, StyleSheet } from 'react-native';

import { TAB_BAR_PILL_HEIGHT, TAB_BAR_WRAP_PAD } from '@/constants/layout';
import { lightTheme, darkTheme } from '@/theme';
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

  it.each(['ios', 'android'] as const)('leaves capture and app previews unrestricted on %s', async platform => {
    jest.clearAllMocks();
    const os = jest.replaceProperty(Platform, 'OS', platform);
    try {
      await renderApp('/dashboard');
      expect(await screen.findByText(/Needs your attention/)).toBeOnTheScreen();
      expect(ScreenCapture.allowScreenCaptureAsync).toHaveBeenCalledWith('doctor-session');
      expect(ScreenCapture.disableAppSwitcherProtectionAsync).toHaveBeenCalledTimes(platform === 'ios' ? 1 : 0);
      expect(ScreenCapture.usePreventScreenCapture).not.toHaveBeenCalled();
      expect(ScreenCapture.preventScreenCaptureAsync).not.toHaveBeenCalled();
      expect(ScreenCapture.enableAppSwitcherProtectionAsync).not.toHaveBeenCalled();
    } finally {
      os.restore();
    }
  });

  it('still opens the dashboard if the OS cannot restore capture settings', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'ios');
    try {
      jest.mocked(ScreenCapture.allowScreenCaptureAsync).mockRejectedValueOnce(new Error('Unavailable'));
      jest.mocked(ScreenCapture.disableAppSwitcherProtectionAsync).mockRejectedValueOnce(new Error('Unavailable'));
      await renderApp('/dashboard');
      expect(await screen.findByText(/Needs your attention/)).toBeOnTheScreen();
    } finally {
      os.restore();
    }
  });

  it.each(SCREENS)('renders %s', async (path, expectedText) => {
    const app = await renderApp(path);
    await waitFor(() => expect(app.getPathname()).toBe(path));
    expect(await screen.findByText(expectedText)).toBeOnTheScreen();
    expect(screen.queryByText('Something went wrong')).toBeNull();
  });

  afterEach(() => jest.restoreAllMocks());

  it('filters alerts, marks all read and keeps read items in All', async () => {
    await renderApp('/notifications');
    await fireEvent.press(await screen.findByRole('tab', { name: 'Unread (5)' }));
    expect(screen.getAllByText(/min ago/)[0]).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button',{name:'Mark all as read'}));
    expect(await screen.findByText('All read — nothing to handle here.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab',{name:'All'}));
    await fireEvent.press(screen.getByRole('button',{name:/New online appointment/}));
    expect(await screen.findByText('Fatou Diallo')).toBeOnTheScreen();
  });

  it.each([
    ['Invitations received', '/invitations'],
    ['Notifications', '/notifications'],
  ])('keeps session restore silent and gives one light tap for %s', async (label, route) => {
    jest.clearAllMocks();
    const app = await renderApp('/dashboard');
    const action = await screen.findByRole('button', { name: new RegExp('^' + label) });
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    await fireEvent.press(action);
    await waitFor(() => expect(app.getPathname()).toBe(route));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('uses the iOS tab controller and responds to native tab selection', async () => {
    jest.mocked(Haptics.selectionAsync).mockClear();
    const app = await renderApp('/dashboard');
    let host = (await screen.findByTestId('shell-header')).parent;
    while (host && !host.props.onTabSelected) host = host.parent;
    if (!host) throw new Error('Missing native tab controller');
    expect(host.props.tabBarControllerMode).toBe('tabBar');
    expect(host.props.tabBarMinimizeBehavior).toBe('never');
    expect(screen.queryByTestId('tab-overlay')).toBeNull();
    const items = host.children.filter(child => typeof child !== 'string');
    expect(items.map(item => item.props.title)).toEqual(['Home', 'Appointment', 'Schedule', 'Patients', 'More']);
    const target = items.find(item => item.props.title === 'Patients');
    const selectedScreenKey = target?.props.screenKey;
    await fireEvent(host, 'tabSelectionPrevented', {
      nativeEvent: { preventedScreenKey: selectedScreenKey, provenance: 0 },
    });
    await fireEvent(host, 'tabSelected', {
      nativeEvent: { selectedScreenKey, provenance: 1, actionOrigin: 'programmatic-js' },
    });
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    await fireEvent(host, 'tabSelected', {
      nativeEvent: { selectedScreenKey, provenance: 2, actionOrigin: 'user' },
    });
    await waitFor(() => expect(app.getPathname()).toBe('/patients'));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    await fireEvent(host, 'tabSelected', {
      nativeEvent: { selectedScreenKey, provenance: 3, actionOrigin: 'user' },
    });
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it.each(['/dashboard', '/appointments', '/patients', '/schedule', '/more'])(
    'extends the header through the top inset and scrolls under the floating pill on %s',
    async path => {
      jest.replaceProperty(Platform, 'OS', 'android');
      const app = await renderApp(path);
      await waitFor(() => expect(app.getPathname()).toBe(path));
      const header = await screen.findByTestId('shell-header');
      expect([lightTheme.colors.primary, darkTheme.colors.brandDeep]).toContain(StyleSheet.flatten(header.props.style).backgroundColor);
      expect(screen.getByTestId('tab-overlay')).toHaveStyle({ position: 'absolute', backgroundColor: 'transparent' });
      const scroll = screen.getByTestId('shell-scroll');
      expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom)
        .toBeGreaterThanOrEqual(TAB_BAR_PILL_HEIGHT + TAB_BAR_WRAP_PAD * 2);
      expect(StyleSheet.flatten(scroll.parent?.props.style)?.marginBottom).toBeUndefined();
    },
  );

  it('keeps mock visit history separate from future appointments and prescriptions', async () => {
    const app = await renderApp('/patient/p1');
    await screen.findByText('Clinical snapshot');
    await fireEvent.press(await screen.findByRole('tab', { name: 'Visits 0' }));
    expect(await screen.findByText('No consultation recorded yet.')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole('tab', { name: /^Prescriptions/ }));
    expect(await screen.findByText(/3 medicines/)).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole('tab', { name: 'Appts 1' }));
    await fireEvent.press(await screen.findByText('08:30'));
    await waitFor(() => expect(app.getPathname()).toBe('/appointment/a1'));
  });

  it('opens a patient from the loaded mock prescriptions list', async () => {
    const app = await renderApp('/prescriptions');
    await fireEvent.press(await screen.findByText('Nadia Cherif'));
    await waitFor(() => expect(app.getPathname()).toBe('/patient/p5'));
  });

  it('keeps mock notification preferences interactive', async () => {
    await renderApp('/settings');
    const toggle = await screen.findByLabelText('Weekly summary');
    const initial = toggle.props.value;
    await fireEvent(toggle, 'valueChange', !initial);
    await waitFor(() => expect(screen.getByLabelText('Weekly summary').props.value).toBe(!initial));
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

  it('adds a weekly break and keeps it when changing weeks', async () => {
    await renderApp('/schedule');
    const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
    await fireEvent.press(await screen.findByRole('button', { name: /, Select date$/ }));
    await press('Done');
    await press('Schedule a break');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Sunday' }));
    await press('Add slot');
    expect(await screen.findByLabelText(/^Sunday .*09:00–12:00/)).toBeOnTheScreen();
    await press('Next week');
    await fireEvent.press(await screen.findByRole('link', { name: 'Today' }));
    expect(await screen.findByLabelText(/^Sunday .*09:00–12:00/)).toBeOnTheScreen();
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

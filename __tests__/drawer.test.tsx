import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import * as RN from 'react-native';

import { changeLanguage } from '@/core/i18n';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { languageChanged } from '@/core/store/preferencesSlice';
import { store } from '@/core/store/store';
import { renderApp } from '@/test-utils/renderApp';

jest.setTimeout(30_000);

describe('drawer', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    store.dispatch(languageChanged('en'));
    await changeLanguage('en');
    await setStoredApiToken('test-token');
  });

  afterEach(() => jest.restoreAllMocks());

  it.each([320, 430, 1024])('closes and opens the profile from the identity card at %i pt', async width => {
    jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width, height: 800, scale: 2, fontScale: 1.3 });
    jest.spyOn(RN, 'useColorScheme').mockReturnValue(width === 320 ? 'dark' : 'light');
    const app = await renderApp('/dashboard');
    await fireEvent.press(await screen.findByRole('button', { name: 'Open menu' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Today' })).toBeNull());
    expect(app.getPathname()).toBe('/dashboard');
    await fireEvent.press(await screen.findByRole('button', { name: 'Open menu' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Français' }));
    expect(await screen.findByRole('button', { name: 'Se déconnecter' })).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole('button', { name: /Voir le profil, Dr. Amina Khalil/ }));
    await waitFor(() => expect(app.getPathname()).toBe('/profile'));
    await changeLanguage('en');
  });

  it('marks the current destination, shows live counts and navigates', async () => {
    const app = await renderApp('/dashboard');
    await waitFor(() => expect(app.getPathname()).toBe('/dashboard'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Open menu' }));

    expect(await screen.findByRole('button', { name: 'Today', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'My Profile', selected: false })).toBeOnTheScreen();
    // Invitations count comes from the live pending list.
    expect(await screen.findByRole('button', { name: 'Invitations (2)' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();

    await fireEvent.press(screen.getByRole('button', { name: 'My Profile' }));
    await waitFor(() => expect(app.getPathname()).toBe('/profile'));
    expect(await screen.findByText('78% complete')).toBeOnTheScreen();
  });
});

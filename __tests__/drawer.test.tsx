import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { changeLanguage } from '@/core/i18n';
import { setStoredApiToken } from '@/core/storage/secureStorage';
import { renderApp } from '@/test-utils/renderApp';

jest.setTimeout(30_000);

describe('drawer', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await changeLanguage('en');
    await setStoredApiToken('test-token');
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

import AsyncStorage from '@react-native-async-storage/async-storage';
import { screen, waitFor } from '@testing-library/react-native';

import { changeLanguage } from '@/core/i18n';
import { introCompleted } from '@/core/store/preferencesSlice';
import { store } from '@/core/store/store';
import { renderApp } from '@/test-utils/renderApp';

jest.setTimeout(30_000);

describe('signed-out guards', () => {
  beforeAll(async () => {
    await AsyncStorage.clear();
    await changeLanguage('en');
    store.dispatch(introCompleted());
  });

  it('redirects a deep link into the app shell to sign-in', async () => {
    const app = await renderApp('/patient/p1');
    await waitFor(() => expect(app.getPathname()).toBe('/login'));
    expect(screen.queryByText('Penicillin')).toBeNull();
  });

  it('skips the intro once it has been completed', async () => {
    const app = await renderApp('/');
    await waitFor(() => expect(app.getPathname()).toBe('/login'));
  });

  it('opens the sign-up flow from sign-in', async () => {
    const app = await renderApp('/sign-up');
    await waitFor(() => expect(app.getPathname()).toBe('/sign-up'));
    expect(await screen.findByText('Join as a Provider')).toBeOnTheScreen();
  });

  it('rejects a WebView URL that is not http(s)', async () => {
    const app = await renderApp('/web-view?url=javascript%3Aalert(1)&title=Terms');
    await waitFor(() => expect(app.getPathname()).toBe('/web-view'));
    expect(await screen.findByText('Link unavailable')).toBeOnTheScreen();
  });
});

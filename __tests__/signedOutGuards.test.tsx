import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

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
    expect(await screen.findByRole('progressbar', { name: 'Step 1 of 3' })).toBeOnTheScreen();
    expect(screen.getByText('What you’ll need')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(app.getPathname()).toBe('/sign-up-complete-profile'));
    expect(screen.getByRole('progressbar', { name: 'Step 2 of 3' })).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('First Name *'), 'Test');
    await fireEvent.changeText(screen.getByLabelText('Last Name *'), 'Doctor');
    await fireEvent.press(screen.getByLabelText(/^Date of birth/));
    await fireEvent.press(screen.getByText('Done'));
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(app.getPathname()).toBe('/sign-up-account'));
    await fireEvent.changeText(screen.getByLabelText('Email address'), 'doctor@example.test');
    await fireEvent.changeText(screen.getByLabelText('Phone number'), '70123456');
    expect(screen.getByLabelText('Phone number').props.value).toBe('70 12 34 56');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'Example!12345');
    expect(screen.getByTestId('password-strength')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'Français' }));
    expect(await screen.findByRole('progressbar', { name: 'Étape 3 sur 3' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Adresse e-mail').props.value).toBe('doctor@example.test');
    expect(screen.getByLabelText('Mot de passe').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(app.getPathname()).toBe('/sign-up-complete-profile'));
  });

  it('shows the document skeleton until the legal page finishes loading', async () => {
    await renderApp('/web-view?url=https%3A%2F%2Floktore.com%2Fterms&title=Terms');
    const page = await screen.findByTestId('legal-document');
    expect(screen.getByRole('progressbar', { busy: true })).toBeOnTheScreen();
    await fireEvent(page, 'loadEnd');
    expect(screen.queryByRole('progressbar', { busy: true })).toBeNull();
  });

  it('rejects a WebView URL that is not http(s)', async () => {
    const app = await renderApp('/web-view?url=javascript%3Aalert(1)&title=Terms');
    await waitFor(() => expect(app.getPathname()).toBe('/web-view'));
    expect(await screen.findByText('Link unavailable')).toBeOnTheScreen();
  });
});

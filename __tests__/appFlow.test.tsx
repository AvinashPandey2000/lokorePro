import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { changeLanguage } from '@/core/i18n';
import { renderApp } from '@/test-utils/renderApp';

// End-to-end navigation through the real route tree (src/app): route guards,
// the intro, the mock-mode auth flow, the app shell and sign-out. Kept out of
// src/app because every file there becomes a route.

jest.setTimeout(30_000);

// Exercise the Android pressable tab bar through the complete route flow.
beforeEach(() => { jest.replaceProperty(Platform, 'OS', 'android'); });
afterEach(() => jest.restoreAllMocks());

describe('app flow', () => {
  beforeAll(async () => {
    await AsyncStorage.clear();
    await changeLanguage('en');
  });

  it('walks a first launch from the intro to the dashboard and back out', async () => {
    const router = await renderApp('/');
    const pathname = () => router.getPathname();

    // Signed out, intro not seen: the guard anchor sends us to the intro.
    await waitFor(() => expect(pathname()).toBe('/welcome'));
    await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
    await waitFor(() => expect(pathname()).toBe('/choose-language'));
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Français' }));
    expect(await screen.findByRole('header', { name: 'Choisissez votre langue' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'English' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Retour' }));
    await waitFor(() => expect(pathname()).toBe('/welcome'));
    await fireEvent.press(screen.getByRole('button', { name: 'Commencer' }));
    await waitFor(() => expect(pathname()).toBe('/choose-language'));
    expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(pathname()).toBe('/onboarding'));
    await fireEvent.press(screen.getByRole('button', { name: 'Skip the introduction' }));
    await waitFor(() => expect(pathname()).toBe('/login'));

    // Local validation stops an empty submit and says why.
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeOnTheScreen();
    expect(pathname()).toBe('/login');

    await fireEvent.changeText(screen.getByLabelText('Email address'), 'a.khalil@loktore.pro');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'abcd1234');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(pathname()).toBe('/otp-verification'));

    // A short code is rejected before any request.
    await fireEvent.changeText(screen.getByTestId('otp-input'), '12');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify & Continue' }));
    expect(await screen.findByText('Enter the 6-digit code')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('otp-input'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify & Continue' }));
    await waitFor(() => expect(pathname()).toBe('/role-detect'));
    expect(await screen.findByText('Dr. Amina Khalil')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    // Signing in flips the guards; the anchor redirects into the app shell.
    await waitFor(() => expect(pathname()).toBe('/dashboard'));
    expect(await screen.findByText('Needs your attention')).toBeOnTheScreen();

    // Open a patient from the Patients tab.
    await fireEvent.press(screen.getByTestId('tab-patients'));
    await waitFor(() => expect(pathname()).toBe('/patients'));
    await fireEvent.press(await screen.findByRole('button', { name: /Nadia Cherif/ }));
    await waitFor(() => expect(pathname()).toBe('/patient/p5'));
    expect(await screen.findByText('Aspirin')).toBeOnTheScreen();

    // The patient file is pushed over the tabs; Back returns to the list.
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(pathname()).toBe('/patients'));

    // Sign out from More: back to sign-in, and the app shell is guarded again.
    await fireEvent.press(screen.getByTestId('tab-more'));
    await waitFor(() => expect(pathname()).toBe('/more'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(pathname()).toBe('/login'));
  });
});

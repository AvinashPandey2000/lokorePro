import * as Haptics from 'expo-haptics';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import * as RN from 'react-native';

import SignUpScreen from '@/app/(auth)/sign-up';
import SignUpAccountScreen from '@/app/(auth)/sign-up-account';
import { AppError } from '@/core/api/appError';
import { getJson, postJson } from '@/core/api/client';
import { changeLanguage } from '@/core/i18n';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { login, registerProvider, registrationOptions } from '../api/authService';
import { AuthFlowProvider, useAuthFlow } from '../authFlow';
import { ProviderLogin } from '../components/ProviderLogin';
import { ProviderRegistration } from '../components/ProviderRegistration';

jest.mock('@/core/config/env', () => ({ env: { authMode: 'live', appCountry: 'BF' } }));
jest.mock('@/core/api/client', () => ({ postJson: jest.fn(), getJson: jest.fn() }));
jest.mock('expo-router', () => ({ router: { dismissTo: jest.fn(), push: jest.fn() }, Redirect: () => null }));
const email = 'example@example.test';
const password = 'Example!12345';
const account = { id: 'test-provider', roles: ['HEALTHCARE_PROFESSIONAL'] };
const draft = { email, password, countryCode: '+226', phone: '+22670000000' };
const input = {
  ...draft,
  firstName: 'Test',
  lastName: 'Provider',
  countryId: 'country',
  providerTypeId: 'type',
};
const post = jest.mocked(postJson);
beforeAll(async () => {
  await changeLanguage('en');
});
beforeEach(() => jest.clearAllMocks());
const initialWindow = RN.Dimensions.get('window');
afterEach(() => {
  jest.restoreAllMocks();
  RN.Dimensions.set({ window: initialWindow });
});

it('refuses missing tokens, other roles and incomplete registrations', async () => {
  post
    .mockResolvedValueOnce({ account })
    .mockResolvedValueOnce({ account: { roles: ['PATIENT'] }, accessToken: 'test' })
    .mockResolvedValueOnce({ status: 'FAILED' });
  const credentials = { identifier: email, password, persist: true };
  await expect(login(credentials)).rejects.toThrow();
  await expect(login(credentials)).rejects.toMatchObject({ kind: 'forbidden' });
  await expect(registerProvider(input)).rejects.toThrow();
  await expect(registerProvider({ ...input, password: 'short' })).rejects.toThrow();
  expect(post).toHaveBeenCalledTimes(3);
  jest.mocked(getJson).mockResolvedValueOnce('unrouted');
  await expect(registrationOptions()).rejects.toThrow();
});

it.each(['MFA_REQUIRED', 'MFA_SETUP_REQUIRED'])('signs in only after %s succeeds', async code => {
  const context = createTestContext();
  post.mockRejectedValueOnce(new AppError({ kind: 'forbidden', message: 'MFA', code }));
  if (code === 'MFA_SETUP_REQUIRED')
    post.mockResolvedValueOnce({ secret: 'test-key' }).mockResolvedValueOnce({ mfaConfigured: true });
  post.mockResolvedValueOnce({ account, accessToken: 'example-token' });
  await render(<ProviderLogin />, { wrapper: makeWrapper(context) });
  await fireEvent.press(screen.getByText('Sign in'));
  expect(post).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Email address'), email);
  const field = screen.getByLabelText(/^Password/);
  await fireEvent.changeText(field, password.slice(0, -1));
  await fireEvent(field, 'submitEditing', { nativeEvent: { text: password } });
  const otp = await screen.findByLabelText('Enter Verification Code');
  expect(screen.queryByTestId('sign-in-artwork')).toBeNull();
  expect(screen.getByTestId('language-glass')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Email address')).toBeNull();
  expect(context.store.getState().session.status).not.toBe('signedIn');
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  await fireEvent.changeText(otp, '123456');
  await fireEvent.press(screen.getByText('Verify & Continue'));
  await waitFor(() => expect(context.store.getState().session.status).toBe('signedIn'));
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  expect(post).toHaveBeenLastCalledWith('/loktore-identity/api/v1/auth/login', {
    email,
    password,
    totpCode: '123456',
  });
});
function Registration() {
  const { updateDraft } = useAuthFlow();
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    updateDraft({ firstName: input.firstName, lastName: input.lastName, countryId: input.countryId, providerTypeId: input.providerTypeId });
  }, [updateDraft]);
  return <SignUpAccountScreen />;
}
it('uses country-specific professions and stops at pending approval', async () => {
  jest
    .spyOn(RN, 'useWindowDimensions')
    .mockReturnValue({ width: 1024, height: 768, scale: 2, fontScale: 1.2 });
  const context = createTestContext();
  const get = jest.mocked(getJson);
  get
    .mockResolvedValueOnce([
      { id: 'country', nameFr: 'Test country', isoCode2: 'BF' },
      { id: 'second', nameFr: 'Other country', flag: '🇨🇮' },
      { id: 'third', nameFr: 'No flag' },
    ])
    .mockResolvedValueOnce({ items: [{ id: 'type', nameFr: 'Doctor' }] });

  await render(
    <AuthFlowProvider>
      <ProviderRegistration />
    </AuthFlowProvider>,
    { wrapper: makeWrapper(context, 'dark') },
  );
  expect(screen.getByRole('progressbar', { name: 'Step 2 of 3' })).toBeOnTheScreen();
  await fireEvent.changeText(await screen.findByLabelText('First Name *'), input.firstName);
  await fireEvent.changeText(screen.getByLabelText('Last Name *'), input.lastName);
  await fireEvent.press(await screen.findByLabelText('Country of practice, Select'));
  expect(await screen.findByText('🇧🇫', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('🇨🇮', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('No flag')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText('Test country'));
  expect(screen.getByText('🇧🇫', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByLabelText('Country of practice, Test country')).toBeOnTheScreen();
  await fireEvent.press(await screen.findByLabelText('Profession, Select'));
  await fireEvent.press(await screen.findByText('Doctor'));
  await fireEvent.press(screen.getByText('Continue'));
  expect(router.push).toHaveBeenCalledWith('/sign-up-account');
  expect(post).not.toHaveBeenCalled();
});

it('requires both documents and a compliant password before registering', async () => {
  const context = createTestContext();
  post.mockRejectedValueOnce(new AppError({ kind: 'validation', code: 'DUPLICATE_EMAIL', message: 'internal' }))
    .mockResolvedValueOnce({ id: 'application', status: 'PENDING', emailVerificationSent: true });
  await render(<AuthFlowProvider><Registration /></AuthFlowProvider>, { wrapper: makeWrapper(context) });
  expect(screen.getByRole('progressbar', { name: 'Step 3 of 3' })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Email address'), email);
  await fireEvent.changeText(screen.getByLabelText('Phone number'), '70000000');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'example!12345');
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'example!12345');
  await fireEvent.press(screen.getByText('Submit application'));
  expect(screen.getByText(/Use 12 or more/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), password);
  await fireEvent.press(screen.getByText('Submit application'));
  expect(screen.getByText(/Review both documents/)).toBeOnTheScreen();
  expect(post).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: 'Terms & Conditions' }));
  await fireEvent.press(screen.getByText('Mark as read'));
  expect(screen.getByRole('button', { name: 'Accept draft terms' })).toBeDisabled();
  await fireEvent.press(screen.getByText('Mark as read'));
  await fireEvent.press(screen.getByText('Accept draft terms'));
  expect(screen.getByRole('checkbox')).toBeChecked();
  await fireEvent.press(screen.getByText('Submit application'));
  expect(await screen.findByText(/already has an account/)).toBeOnTheScreen();
  expect(screen.queryByText('internal')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Email address'), 'corrected@example.test');
  expect(screen.queryByText(/already has an account/)).toBeNull();
  await fireEvent.press(screen.getByText('Submit application'));
  expect(await screen.findByText('Application submitted')).toBeTruthy();
  expect(screen.getByText(/Check your inbox and spam/)).toBeOnTheScreen();
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(post).toHaveBeenLastCalledWith('/loktore-identity/api/v1/provider-registration-requests', {
    email: 'corrected@example.test',
    password,
    phone: { countryCode: '+226', number: '70000000' },
    countryId: 'country',
    providerTypeId: 'type',
    firstName: 'Test',
    lastName: 'Provider',
  });
  expect(context.store.getState().session.status).not.toBe('signedIn');
});

it('preserves plus addressing and password punctuation when the login screen receives a 401', async () => {
  const context = createTestContext();
  const address = 'test+provider_1@example.test';
  const pass = 'Demo@1234567';
  post.mockRejectedValueOnce(new AppError({
    kind: 'unauthorized', status: 401, code: 'INVALID_CREDENTIALS', message: 'Rejected',
  }));
  await render(<ProviderLogin />, { wrapper: makeWrapper(context) });
  await fireEvent.changeText(screen.getByLabelText('Email address'), address);
  await fireEvent.changeText(screen.getByLabelText(/^Password/), pass);
  await fireEvent.press(screen.getByText('Sign in'));
  expect(await screen.findByText(/Email or password rejected/)).toBeTruthy();
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/loktore-identity/api/v1/auth/login', { email: address, password: pass });
  expect(context.store.getState().session.status).not.toBe('signedIn');
  post.mockResolvedValueOnce({ account, accessToken: 'example-token' });
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByText('Sign in'));
  await waitFor(() => expect(context.store.getState().session.status).toBe('signedIn'));
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith('/loktore-identity/api/v1/auth/login', { email: address, password });
});

it('keeps email Next separate from password submission and supports revealing the password', async () => {
  RN.Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
  await render(<ProviderLogin />, { wrapper: makeWrapper(createTestContext()) });
  expect(screen.getByTestId('sign-in-artwork')).toBeOnTheScreen();
  const address = screen.getByLabelText('Email address');
  const field = screen.getByLabelText('Password');
  expect(address.props.returnKeyType).toBe('next');
  await fireEvent.changeText(address, email);
  await fireEvent(address, 'submitEditing');
  expect(screen.queryByText('Password is required')).toBeNull();
  expect(field.props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByLabelText('Show password'));
  expect(field.props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByLabelText('Hide password'));
  expect(field.props.secureTextEntry).toBe(true);
  await fireEvent(field, 'submitEditing');
  expect(screen.getByText('Password is required')).toBeOnTheScreen();
  expect(post).not.toHaveBeenCalled();
});

it.each([
  [320, 568, 1, false],
  [390, 844, 1.6, false],
  [768, 1024, 1.2, true],
] as const)('prioritizes French login fields at %s × %s and font scale %s', async (width, height, fontScale, showArt) => {
  RN.Dimensions.set({ window: { width, height, scale: 2, fontScale } });
  await changeLanguage('fr');
  try {
    await render(<ProviderLogin />, { wrapper: makeWrapper(createTestContext(), 'dark') });
    expect(Boolean(screen.queryByTestId('sign-in-artwork'))).toBe(showArt);
    expect(screen.getByPlaceholderText('Saisissez votre mot de passe')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeOnTheScreen();
  } finally {
    await changeLanguage('en');
  }
});

it('switches sign-in language without submitting or clearing the form', async () => {
  const context = createTestContext();
  await render(<ProviderLogin />, { wrapper: makeWrapper(context) });
  await fireEvent.changeText(screen.getByLabelText('Email address'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('radio', { name: 'Français' }));
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked();
  expect(screen.getByTestId('language-glass')).toBeOnTheScreen();
  expect(screen.getByLabelText('Adresse e-mail').props.value).toBe(email);
  expect(screen.getByLabelText('Mot de passe').props.secureTextEntry).toBe(true);
  expect(screen.getByLabelText('Mot de passe').props.value).toBe(password);
  await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeOnTheScreen();
  expect(post).not.toHaveBeenCalled();
});

it('keeps the language selector available when returning from two-step verification', async () => {
  post.mockRejectedValueOnce(new AppError({ kind: 'forbidden', message: 'MFA', code: 'MFA_REQUIRED' }));
  await render(<ProviderLogin />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent.changeText(screen.getByLabelText('Email address'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByText('Sign in'));
  await screen.findByLabelText('Enter Verification Code');
  await fireEvent.press(screen.getByRole('radio', { name: 'Français' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Retour' }));
  expect(screen.getByTestId('language-glass')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked();
  expect(screen.getByLabelText('Adresse e-mail').props.value).toBe(email);
  await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
  expect(post).toHaveBeenCalledTimes(1);
});

it('explains approval before collecting live provider details', async () => {
  await render(<SignUpScreen />, { wrapper: makeWrapper(createTestContext()) });
  expect(screen.getByText('Account approval')).toBeOnTheScreen();
  expect(screen.queryByRole('radio', { name: /Provider/ })).toBeNull();
});

it('reserves the final strength segment for a password meeting the live minimum', async () => {
  await render(<AuthFlowProvider><Registration /></AuthFlowProvider>, { wrapper: makeWrapper(createTestContext()) });
  const field = screen.getByLabelText('Password');
  await fireEvent.changeText(field, 'Example!123');
  expect(screen.getByTestId('password-strength').props.accessibilityValue.now).toBe(3);
  await fireEvent.changeText(field, 'Example!1234');
  expect(screen.getByTestId('password-strength').props.accessibilityValue.now).toBe(4);
});

it.each([
  [true, 'sent'],
  [false, 'failed'],
  [undefined, 'unknown'],
] as const)('reports verification email dispatch %s independently of approval', async (emailVerificationSent, delivery) => {
  post.mockResolvedValueOnce({ id: 'request', status: 'PENDING', emailVerificationSent });
  await expect(registerProvider(input)).resolves.toBe(delivery);
});

it.each([
  ['EMAIL_VERIFICATION_REQUIRED', /Open the verification link/],
  ['ACCOUNT_PENDING_APPROVAL', /awaiting administrator approval/],
] as const)('explains %s before sign-in', async (code, copy) => {
  post.mockRejectedValueOnce(new AppError({ kind: 'forbidden', code, message: 'internal' }));
  const context = createTestContext();
  await render(<ProviderLogin />, { wrapper: makeWrapper(context) });
  await fireEvent.changeText(screen.getByLabelText('Email address'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByText('Sign in'));
  expect(await screen.findByText(copy)).toBeOnTheScreen();
  expect(context.store.getState().session.status).not.toBe('signedIn');
});

it('uses the final autofill values when edits and Sign in arrive together', async () => {
  const context = createTestContext();
  post.mockResolvedValueOnce({ account, accessToken: 'example-token' });
  await render(<ProviderLogin />, { wrapper: makeWrapper(context) });
  const address = screen.getByLabelText('Email address');
  const field = screen.getByLabelText('Password');
  const button = screen.getByRole('button', { name: 'Sign in' });
  await fireEvent.changeText(address, 'old@example.test');
  await fireEvent.changeText(field, 'Old-password1');
  await act(async () => {
    await fireEvent.changeText(address, email);
    await fireEvent.changeText(field, password);
    await fireEvent.press(button);
    await fireEvent.press(button);
  });
  await waitFor(() => expect(context.store.getState().session.status).toBe('signedIn'));
  expect(post).toHaveBeenCalledWith('/loktore-identity/api/v1/auth/login', { email, password });
  expect(post).toHaveBeenCalledTimes(1);
});

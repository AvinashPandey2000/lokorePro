import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import OtpVerificationScreen from '@/app/(auth)/otp-verification';
import ResetPasswordScreen from '@/app/(auth)/reset-password';
import WelcomeScreen from '@/app/(intro)/welcome';
import * as toast from '@/core/feedback/toast';
import { changeLanguage } from '@/core/i18n';
import { lightTheme } from '@/theme';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { AuthFlowProvider } from '../authFlow';
import { PasswordStrength } from '../components/PasswordStrength';
import { passwordStrength } from '../model';
import { OTP_RESEND_SECONDS, formatCountdown, useResendCountdown } from '../useResendCountdown';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() },
  useLocalSearchParams: () => ({ intent: 'login' }),
}));

const renderScreen = async (ui: React.ReactElement) => {
  const Base = makeWrapper(createTestContext());
  return render(ui, {
    wrapper: ({ children }) => (
      <Base>
        <AuthFlowProvider>{children}</AuthFlowProvider>
      </Base>
    ),
  });
};

beforeAll(async () => {
  await changeLanguage('en');
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('resend countdown', () => {
  it('formats m:ss and clamps negatives', () => {
    expect(formatCountdown(24)).toBe('0:24');
    expect(formatCountdown(5)).toBe('0:05');
    expect(formatCountdown(75)).toBe('1:15');
    expect(formatCountdown(-3)).toBe('0:00');
  });

  it('counts down to zero and restarts', async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() => useResendCountdown(3));
    expect(result.current).toMatchObject({ remaining: 3, canResend: false });
    for (let i = 0; i < 5; i += 1) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
    expect(result.current).toMatchObject({ remaining: 0, canResend: true });
    await act(async () => {
      result.current.restart();
    });
    expect(result.current).toMatchObject({ remaining: 3, canResend: false });
  });
});

describe('password strength', () => {
  it('scores length, digit, letter and symbol', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc')).toBe(1);
    expect(passwordStrength('abc1')).toBe(2);
    expect(passwordStrength('abcd1234')).toBe(3);
    expect(passwordStrength('abcd123!')).toBe(4);
  });

  it('exposes the score to assistive technology', async () => {
    await render(<PasswordStrength password="abcd1234" />, { wrapper: makeWrapper(createTestContext()) });
    expect(screen.getByTestId('password-strength').props.accessibilityValue).toEqual({ min: 0, max: 4, now: 3 });
  });
});

describe('auth screens', () => {
  it('shows the practice illustration on the welcome screen', async () => {
    await render(<WelcomeScreen />, { wrapper: makeWrapper(createTestContext()) });
    expect(screen.getByRole('header', { name: 'Welcome to Loktoré' })).toBeOnTheScreen();
    expect(screen.getByText('Secure access')).toBeOnTheScreen();
    expect(screen.getByTestId('welcome-illustration')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeOnTheScreen();
  });

  it('gates Resend Code behind the countdown, then restarts it', async () => {
    jest.useFakeTimers();
    const spy = jest.spyOn(toast, 'showToast');
    await renderScreen(<OtpVerificationScreen />);
    expect(screen.getByText(formatCountdown(OTP_RESEND_SECONDS))).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Resend Code' })).toBeNull();
    for (let i = 0; i < OTP_RESEND_SECONDS; i += 1) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }
    await fireEvent.press(screen.getByRole('link', { name: 'Resend Code' }));
    expect(spy).toHaveBeenCalledWith({ tone: 'info', title: 'A new code has been sent' });
    expect(screen.getByText('0:30')).toBeOnTheScreen();
  });

  it('shows the reset password rule until a validation error replaces it', async () => {
    await renderScreen(<ResetPasswordScreen />);
    expect(screen.getByTestId('auth-body')).toHaveStyle({ backgroundColor: lightTheme.colors.background });
    expect(screen.getByTestId('shell-header')).toHaveStyle({ backgroundColor: lightTheme.colors.primary });
    expect(screen.getByText('Use at least 8 characters, with letters and numbers')).toBeOnTheScreen();
    expect(screen.getByTestId('password-strength')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reset Password' }));
    expect(screen.queryByText('Use at least 8 characters, with letters and numbers')).toBeNull();
  });
});

import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as Native from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { SlideIllustration } from '../components/SlideIllustration';

import OnboardingScreen from '@/app/(intro)/onboarding';
import { changeLanguage } from '@/core/i18n';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useReducedMotion: jest.fn(() => false),
}));

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

beforeEach(async () => { await changeLanguage('en'); });
afterEach(() => { jest.restoreAllMocks(); jest.clearAllMocks(); });

it('supports continue, back, direct selection and completion', async () => {
  const context = createTestContext();
  await render(<OnboardingScreen />, { wrapper: makeWrapper(context) });
  expect(screen.getByRole('button', { name: 'Go to screen 1 of 3', selected: true })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Your schedule, simplified' })).toBeOnTheScreen();
  expect(screen.queryByText('1 of 3')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Continue to the next screen'));
  expect(screen.getByRole('header', { name: 'Stay connected with your clinics' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Go to screen 2 of 3', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Previous screen'));
  expect(screen.getByRole('button', { name: 'Go to screen 1 of 3', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Go to screen 3 of 3'));
  expect(screen.getByRole('button', { name: 'Go to screen 3 of 3', selected: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Get started with Loktoré'));
  expect(router.replace).toHaveBeenCalledWith('/login');
});

it('updates selected page after swiping and clamps overscroll', async () => {
  Native.Dimensions.set({ window: { width: 390, height: 844, scale: 3, fontScale: 1 } });
  await render(<OnboardingScreen />, { wrapper: makeWrapper(createTestContext()) });
  await fireEvent(screen.getByTestId('intro-slides'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: 390, y: 0 } } });
  expect(screen.getByRole('button', { name: 'Go to screen 2 of 3', selected: true })).toBeOnTheScreen();
  await fireEvent(screen.getByTestId('intro-slides'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: -390, y: 0 } } });
  expect(screen.getByRole('button', { name: 'Go to screen 1 of 3', selected: true })).toBeOnTheScreen();
});

it.each([
  [320, 568, 'light'], [430, 932, 'dark'], [768, 1024, 'light'], [1024, 768, 'dark'], [844, 390, 'light'],
] as const)('fits illustrations at %s × %s in %s mode with reduced motion', async (width, height, scheme) => {
  Native.Dimensions.set({ window: { width, height, scale: 2, fontScale: 1 } });
  jest.mocked(Reanimated.useReducedMotion).mockReturnValue(true);
  await render(<OnboardingScreen />, { wrapper: makeWrapper(createTestContext(), scheme) });
  const style = Native.StyleSheet.flatten(screen.getByTestId('intro-illustration-0').props.style);
  expect(style.height).toBeLessThanOrEqual((Math.min(width, 720) - 48) * 2 / 3);
  expect(style.opacity).toBe(1);
  expect(style.transform).toContainEqual({ scale: 1 });
  await fireEvent.press(screen.getByLabelText('Skip the introduction'));
  expect(router.replace).toHaveBeenCalledWith('/login');
});

it('recedes and fades artwork away from its page, then restores it on a cancelled swipe', async () => {
  const { result } = await renderHook(() => Reanimated.useSharedValue(0.5));
  const progress = result.current;
  const illustration = () => <SlideIllustration title="Title" description="Description" source={1} page={0} progress={progress} height={180} reducedMotion={false} />;
  const view = await render(illustration(), { wrapper: makeWrapper(createTestContext()) });
  const halfway = Native.StyleSheet.flatten(screen.getByTestId('intro-illustration-0').props.style);
  expect(halfway.opacity).toBeLessThan(1);
  expect(halfway.transform).toContainEqual({ scale: 0.84 });
  progress.set(0);
  await view.rerender(illustration());
  const restored = Native.StyleSheet.flatten(screen.getByTestId('intro-illustration-0').props.style);
  expect(restored.opacity).toBe(1);
  expect(restored.transform).toContainEqual({ scale: 1 });
});

it('exposes only the current French slide and announces its position', async () => {
  await changeLanguage('fr');
  await render(<OnboardingScreen />, { wrapper: makeWrapper(createTestContext(), 'dark') });
  expect(screen.getByRole('header').props.children).toBe('Votre agenda simplifié');
  await fireEvent.press(screen.getByLabelText('Aller à l’écran 3 sur 3'));
  expect(screen.getByRole('header').props.children).toBe('Votre confidentialité avant tout');
  expect(screen.getByRole('button', { name: 'Commencer avec Loktoré' })).toBeOnTheScreen();
});

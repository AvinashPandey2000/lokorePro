import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Platform, Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { motion } from '@/theme';
import { hapticLight, hapticMedium, hapticSelection } from '@/utils/haptics';

import { TactilePressable } from '../TactilePressable';

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

it('springs on contact and only gives feedback on a completed press', async () => {
  const spring = jest.spyOn(Reanimated, 'withSpring');
  const onPress = jest.fn();
  const onPressOut = jest.fn();
  await render(
    <TactilePressable testID="cta" onPress={onPress} onPressOut={onPressOut} hapticType="light">
      {({ pressed }) => <Text>{pressed ? 'Holding' : 'Book'}</Text>}
    </TactilePressable>,
  );
  const cta = screen.getByTestId('cta');
  await fireEvent(cta, 'pressIn');
  expect(spring).toHaveBeenCalledWith(0.96, motion.spring.tactile);
  await fireEvent(cta, 'pressOut');
  expect(spring).toHaveBeenCalledWith(1, motion.spring.tactile);
  expect(onPressOut).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  await fireEvent.press(cta);
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('honours reduced motion and disabled state', async () => {
  jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
  const spring = jest.spyOn(Reanimated, 'withSpring');
  const onPress = jest.fn();
  await render(
    <>
      <TactilePressable testID="plain" onPress={onPress} />
      <TactilePressable testID="disabled" onPress={onPress} hapticType="light" disabled />
    </>,
  );
  await fireEvent(screen.getByTestId('plain'), 'pressIn');
  await fireEvent.press(screen.getByTestId('plain'));
  await fireEvent.press(screen.getByTestId('disabled'));
  expect(spring).not.toHaveBeenCalled();
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});

it('ignores unavailable native hardware and skips web', async () => {
  jest.mocked(Haptics.impactAsync).mockRejectedValueOnce(new Error('Unavailable'));
  await expect(hapticMedium()).resolves.toBeUndefined();
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
  jest.replaceProperty(Platform, 'OS', 'web');
  await hapticLight();
  await hapticSelection();
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
});

it('preserves hover styles and a custom press depth', async () => {
  const spring = jest.spyOn(Reanimated, 'withSpring');
  const style = jest.fn(() => null);
  const onHoverOut = jest.fn();
  await render(<TactilePressable testID="custom" scaleTo={0.98} style={style} onHoverOut={onHoverOut} />);
  const button = screen.getByTestId('custom');
  await fireEvent(button, 'hoverIn');
  expect(style).toHaveBeenLastCalledWith({ pressed: false, hovered: true });
  await fireEvent(button, 'hoverOut');
  expect(onHoverOut).toHaveBeenCalledTimes(1);
  await fireEvent(button, 'pressIn');
  expect(spring).toHaveBeenCalledWith(0.98, motion.spring.tactile);
});

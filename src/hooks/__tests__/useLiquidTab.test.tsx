import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { selectionAsync } from 'expo-haptics';
import { View } from 'react-native';
import { GestureDetector, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { useLiquidTab } from '../useLiquidTab';

function Tabs({ onSelect }: { onSelect: (index: number) => boolean }) {
  const tab = useLiquidTab({ selectedIndex: 0, count: 3, onSelect });
  return (
    <GestureDetector gesture={tab.pan}>
      <View testID="bar" onLayout={tab.onLayout} />
    </GestureDetector>
  );
}

it('only ticks for an accepted change, never for movement, cancellation, reselection or veto', async () => {
  const onSelect = jest.fn(() => true);
  await render(<Tabs onSelect={onSelect} />);
  await fireEvent(screen.getByTestId('bar'), 'layout', { nativeEvent: { layout: { width: 300, height: 48 } } });
  const drag = async (x: number, y = 24) => {
    await act(async () => {
      fireGestureHandler(getByGestureTestId('liquid-tab-drag'), [
        { state: State.BEGAN, x: 10, y: 24 },
        { state: State.ACTIVE, x: 120, y: 24 },
        { state: State.ACTIVE, x: 190, y: 24 },
        { state: State.END, x, y },
      ]);
    });
  };
  await drag(220, 100);
  expect(onSelect).not.toHaveBeenCalled();
  await drag(20);
  onSelect.mockReturnValueOnce(false);
  await drag(150);
  expect(selectionAsync).not.toHaveBeenCalled();
  await drag(240);
  expect(onSelect.mock.calls).toEqual([[0], [1], [2]]);
  expect(selectionAsync).toHaveBeenCalledTimes(1);
});

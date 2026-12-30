import { render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, View } from 'react-native';

import { createTestContext, makeWrapper } from '@/test-utils/providers';
import { Button } from '../Button';
import { FluidGrid } from '../FluidGrid';

const initialWindow = Dimensions.get('window');
afterEach(() => Dimensions.set({ window: initialWindow }));

it.each([
  [320, 568, 1, '47%'],
  [375, 667, 1, '47%'],
  [390, 844, 1, '47%'],
  [402, 874, 1, '47%'],
  [390, 844, 1.2, '47%'],
  [402, 874, 1.2, '47%'],
  [320, 568, 1.4, '100%'],
  [1024, 768, 1, '47%'],
] as const)('keeps actions aligned at %i × %i, scale %f', async (width, height, fontScale, basis) => {
  Dimensions.set({ window: { width, height, fontScale, scale: 2 } });
  await render(
    <FluidGrid tabletCols={2}>
      <Button paired title="Book visit" iconLeft="plus" />
      <Button paired title="Schedule" iconLeft="calendarWeek" variant="secondary" />
    </FluidGrid>,
    { wrapper: makeWrapper(createTestContext()) },
  );
  for (const name of ['Book visit', 'Schedule']) {
    const action = screen.getByRole('button', { name });
    expect(action).toHaveStyle({ flexGrow: 1 });
    expect(StyleSheet.flatten(action.parent?.props.style)).toMatchObject({ flexBasis: basis });
  }
});

it('keeps tablet cards four across while a two-action group uses two columns', async () => {
  Dimensions.set({ window: { width: 1024, height: 1366, scale: 2, fontScale: 1 } });
  await render(
    <FluidGrid><View testID="summary" /></FluidGrid>,
    { wrapper: makeWrapper(createTestContext()) },
  );
  expect(StyleSheet.flatten(screen.getByTestId('summary').parent?.props.style)).toMatchObject({ flexBasis: '23%' });
});

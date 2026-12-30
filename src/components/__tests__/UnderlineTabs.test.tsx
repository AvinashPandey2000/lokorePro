import * as Haptics from 'expo-haptics';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { UnderlineTabs } from '../UnderlineTabs';

describe('UnderlineTabs', () => {
  it('appends counts to labels, marks the selected tab and reports presses', async () => {
    const onChange = jest.fn();
    await render(
      <UnderlineTabs
        tabs={[
          { key: 'summary', label: 'Summary' },
          { key: 'visits', label: 'Visits', count: 2 },
        ]}
        value="summary"
        onChange={onChange}
      />,
      { wrapper: makeWrapper(createTestContext()) },
    );
    expect(screen.getByRole('tab', { name: 'Summary' })).toBeSelected();
    const visits = screen.getByRole('tab', { name: 'Visits 2' });
    expect(visits).not.toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Summary' }));
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    await fireEvent.press(visits);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('visits');
  });
});

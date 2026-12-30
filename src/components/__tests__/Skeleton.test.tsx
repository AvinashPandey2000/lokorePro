import { render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';
import * as motion from 'react-native-reanimated';

import { changeLanguage } from '@/core/i18n';
import { AvailableTimes } from '@/features/appointments/components/TimeGroups';
import { useSlots } from '@/features/appointments/providerHooks';
import { createTestContext, makeWrapper } from '@/test-utils/providers';
import { QueryState } from '../QueryState';
import { SkeletonList, type SkeletonLayout } from '../Skeleton';

beforeAll(async () => {
  await changeLanguage('en');
});
const originalWindow = RN.Dimensions.get('window');
afterEach(() => {
  jest.restoreAllMocks();
  RN.Dimensions.set({ window: originalWindow });
});

const layouts: SkeletonLayout[] = [
  'line',
  'today',
  'stats',
  'people',
  'agenda',
  'visit',
  'choices',
  'field',
  'details',
  'list',
  'settings',
  'profile',
  'document',
  'dashboard',
  'schedule',
];
it.each(layouts)('announces one busy region for %s', async layout => {
  await render(<SkeletonList layout={layout} />, { wrapper: makeWrapper(createTestContext(), 'dark') });
  expect(screen.getByRole('progressbar', { busy: true })).toBeOnTheScreen();
  expect(screen.queryAllByTestId('skeleton-cell')).toHaveLength(
    layout === 'dashboard' || layout === 'stats' ? 4 : layout === 'schedule' ? 5 : layout === 'today' ? 2 : 0,
  );
});

it('stays static when reduced motion is enabled', async () => {
  jest.spyOn(motion, 'useReducedMotion').mockReturnValue(true);
  const repeat = jest.spyOn(motion, 'withRepeat');
  await render(<SkeletonList />, { wrapper: makeWrapper(createTestContext()) });
  expect(repeat).not.toHaveBeenCalled();
  expect(screen.getByRole('progressbar')).toBeOnTheScreen();
});

it('cancels the shared pulse when cached content becomes available during a refetch', async () => {
  const cancel = jest.spyOn(motion, 'cancelAnimation');
  const repeat = jest.spyOn(motion, 'withRepeat');
  const view = (data?: string) => (
    <QueryState
      layout="people"
      query={{ data, error: null, isPending: !data, isError: false, isFetching: true, refetch: jest.fn() }}
    >
      {text => <RN.Text>{text}</RN.Text>}
    </QueryState>
  );
  const { rerender } = await render(view(), { wrapper: makeWrapper(createTestContext()) });
  expect(repeat).toHaveBeenCalledTimes(1);
  await rerender(view('Ready'));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(screen.getByText('Ready')).toBeOnTheScreen();
});

function PendingSlots({ booking, inset }: { booking: boolean; inset: boolean }) {
  // An unset service leaves the query pending without making an API call.
  const query = useSlots('', '', '');
  return (
    <AvailableTimes
      query={query}
      booking={booking}
      inset={inset}
      date="2099-01-01"
      available={[]}
      selected=""
      onSelect={jest.fn()}
    />
  );
}

it.each([
  [320, 640, 1, true, false, 4],
  [360, 740, 1, false, true, 4],
  [390, 844, 1, true, false, 8],
  [390, 844, 1.4, true, false, 4],
  [844, 390, 1, false, false, 6],
  [1024, 1366, 1, true, false, 8],
] as const)(
  'sizes slot placeholders for %i x %i at scale %f',
  async (width, height, fontScale, booking, inset, count) => {
    RN.Dimensions.set({ window: { width, height, fontScale, scale: 2 } });
    await render(<PendingSlots booking={booking} inset={inset} />, {
      wrapper: makeWrapper(createTestContext()),
    });
    expect(screen.getAllByTestId('skeleton-cell')).toHaveLength(count);
  },
);

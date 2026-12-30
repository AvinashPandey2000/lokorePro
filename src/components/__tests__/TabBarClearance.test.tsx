import { renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { TAB_BAR_PILL_HEIGHT, TAB_BAR_WRAP_PAD } from '@/constants/layout';
import { useTabBarClearance } from '../shell/LiquidTabBar';

const bar = TAB_BAR_PILL_HEIGHT + TAB_BAR_WRAP_PAD * 2;

it.each([[82, 82], [34, bar + 34], [0, bar]])('reserves the tab bar once for iOS inset %i', async (bottom, expected) => {
  const { result } = await renderHook(useTabBarClearance, {
    wrapper: ({ children }: PropsWithChildren) => (
      <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom }}>
        {children}
      </SafeAreaInsetsContext.Provider>
    ),
  });
  expect(result.current).toBe(expected);
});

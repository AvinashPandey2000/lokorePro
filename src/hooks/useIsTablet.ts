import { useWindowDimensions } from 'react-native';

import { TABLET_BREAKPOINT } from '@/constants/layout';

/** Live tablet check — follows rotation and split-screen, unlike a load-time constant. */
export const useIsTablet = (): boolean => {
  const { width } = useWindowDimensions();
  return width >= TABLET_BREAKPOINT;
};

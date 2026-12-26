import { Drawer } from 'expo-router/drawer';
import { useWindowDimensions } from 'react-native';

import { DrawerContent } from '@/features/provider/components/DrawerContent';
import { useScreenPrivacy } from '@/features/session/useScreenPrivacy';
import { useTheme } from '@/theme';

/** Widest the drawer gets; on phones it is 86% of the screen. */
const DRAWER_MAX_WIDTH = 360;
const DRAWER_WIDTH_RATIO = 0.86;

export default function AppLayout() {
  useScreenPrivacy();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        // Opened only from the header menu button, so horizontal swipes on
        // week views and carousels are never hijacked.
        swipeEnabled: false,
        overlayColor: theme.colors.overlay,
        drawerStyle: { width: Math.min(DRAWER_MAX_WIDTH, width * DRAWER_WIDTH_RATIO), backgroundColor: theme.colors.card, borderTopRightRadius: theme.radius.xl, borderBottomRightRadius: theme.radius.xl, overflow: 'hidden' },
      }}
    >
      <Drawer.Screen name="(stack)" />
    </Drawer>
  );
}

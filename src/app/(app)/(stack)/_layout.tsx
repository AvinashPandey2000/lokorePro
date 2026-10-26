import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

/** Secondary screens are pushed over the tabs. */
export default function AppStackLayout() {
  const theme = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

import { Stack } from 'expo-router';

import { AuthFlowProvider } from '@/features/auth/authFlow';
import { useTheme } from '@/theme';

export default function AuthLayout() {
  const theme = useTheme();
  return (
    <AuthFlowProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }} />
    </AuthFlowProvider>
  );
}

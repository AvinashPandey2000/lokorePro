import { Stack } from 'expo-router';

import { env } from '@/core/config/env';
import { AuthFlowProvider } from '@/features/auth/authFlow';
import { useTheme } from '@/theme';

export default function AuthLayout() {
  const theme = useTheme();
  return (
    <AuthFlowProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="login" />
        <Stack.Protected guard={env.authMode === 'mock'}>
          <Stack.Screen name="otp-verification" />
          <Stack.Screen name="role-detect" />
          <Stack.Screen name="success-sign-up" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-password" />
          <Stack.Screen name="success-reset-password" />
        </Stack.Protected>
      </Stack>
    </AuthFlowProvider>
  );
}

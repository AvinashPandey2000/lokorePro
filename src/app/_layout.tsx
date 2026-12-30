import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useSegments } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Provider as ReduxProvider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { RootErrorBoundary } from '@/components/ErrorBoundary';
import { ToastHost } from '@/components/ToastHost';
import { changeLanguage } from '@/core/i18n';
import { logger } from '@/core/logging/logger';
import { initCrashReporting } from '@/core/logging/crashReporting';
// Also registers the headless background-notification task at module scope,
// which must happen even when JS boots without rendering (app killed).
import { configureForegroundPresentation } from '@/core/notifications/notifications';
import { NotificationsBridge } from '@/core/notifications/NotificationsBridge';
import { queryClient, wireQueryLifecycle } from '@/core/query/queryClient';
import { selectIsSignedIn, selectSessionStatus, useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { persistor, store } from '@/core/store/store';
import { restoreSession, wireApiSession } from '@/features/session/sessionService';
import { useIdleLogout } from '@/features/session/useIdleLogout';
import { useSession } from '@/features/session/useSession';
import { ThemeProvider, useTheme } from '@/theme';

// Startup order matters: crash reporting first, so a throw while the modules
// below evaluate is still reported; the splash stays up until the persisted
// preferences and the session are restored, so the first frame is already the
// right screen.
initCrashReporting();
void SplashScreen.preventAutoHideAsync();
configureForegroundPresentation();
wireApiSession({ dispatch: store.dispatch, queryClient });

export const unstable_settings = {
  anchor: 'index',
};

function AppNavigator() {
  const theme = useTheme();
  const segments = useSegments();
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectSessionStatus);
  const signedIn = useAppSelector(selectIsSignedIn);
  const { signOut } = useSession();
  const { registerActivity } = useIdleLogout({
    enabled: signedIn,
    onTimeout: () => {
      void signOut('idle');
    },
  });

  useEffect(() => wireQueryLifecycle(), []);

  useEffect(() => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
    // Release the previous session guard if a JS update retained the native window.
    void ScreenCapture.allowScreenCaptureAsync('doctor-session').catch(() => {
      logger.warn('Could not restore screen capture');
    });
    if (Platform.OS === 'ios') {
      void ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => {
        logger.warn('Could not restore app previews');
      });
    }
  }, []);

  useEffect(() => {
    void restoreSession({ dispatch });
  }, [dispatch]);

  useEffect(() => {
    if (status !== 'restoring') SplashScreen.hide();
  }, [status]);

  if (status === 'restoring') {
    return null;
  }

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.background }]} onTouchStart={registerActivity}>
      <StatusBar style={theme.dark || signedIn || segments[0] === '(auth)' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(intro)" />
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
      {signedIn ? <NotificationsBridge /> : null}
      <ToastHost />
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <ReduxProvider store={store}>
        <ThemeProvider>
          {/* Inside the store and theme so its Retry can still render; outside
              everything else so a throw in navigation is contained. */}
          <RootErrorBoundary>
            <QueryClientProvider client={queryClient}>
              <PersistGate
                persistor={persistor}
                onBeforeLift={() => {
                  const language = store.getState().preferences.language;
                  if (language) void changeLanguage(language);
                }}
              >
                <KeyboardProvider>
                  <AppNavigator />
                </KeyboardProvider>
              </PersistGate>
            </QueryClientProvider>
          </RootErrorBoundary>
        </ThemeProvider>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});

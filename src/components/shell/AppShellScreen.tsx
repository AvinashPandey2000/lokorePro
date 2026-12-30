import { DrawerActions } from 'expo-router/react-navigation';
import { router, useIsFocused, useNavigation } from 'expo-router';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TABLET_CONTENT_MAX } from '@/constants/layout';
import { useLocale } from '@/core/i18n/useLocale';
import { useUnreadCount } from '@/features/notifications/hooks';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles } from '@/theme';
import { hapticLight } from '@/utils/haptics';

import { AppHeader } from '../AppHeader';
import { useTabBarClearance } from './LiquidTabBar';

// The standard app-shell frame: header (menu or back + bell) + optional chrome
// (sub-tabs, filters) + scrolling body, in a centred 720pt column on tablets.
// Scroll behind the floating bar, with enough trailing space to expose the last control.

export interface AppShellScreenProps {
  title: string;
  subtitle?: string;
  /** Pushed screens get a back button instead of the drawer menu. */
  onBack?: () => void;
  hideBell?: boolean;
  header?: ReactNode;
  chrome?: ReactNode;
  /** Fixed action area inside the screen safe area and tablet column. */
  footer?: ReactNode;
  /** Floats above the tab bar, with scroll clearance for the last row. */
  floatingAction?: ReactNode;
  scrollRef?: Ref<KeyboardAwareScrollViewRef>;
  scrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Rendered outside the scroll body (sheets, dialogs). */
  overlay?: ReactNode;
  children: ReactNode;
}

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  column: { width: '100%', alignSelf: 'center' },
  columnTablet: { maxWidth: TABLET_CONTENT_MAX },
  fill: { flex: 1 },
  floating: {
    position: 'absolute',
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
  },
  body: { padding: theme.spacing.lg, gap: theme.spacing.lg, paddingBottom: theme.spacing.xl },
}));

export function AppShellScreen({
  title,
  subtitle,
  onBack,
  hideBell = false,
  header,
  chrome,
  footer,
  floatingAction,
  scrollRef,
  scrollable = true,
  contentStyle,
  overlay,
  children,
}: AppShellScreenProps) {
  const styles = useStyles();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const { t } = useLocale();
  const isTablet = useIsTablet();
  const unread = useUnreadCount();
  const tabClearance = useTabBarClearance();
  const isTabScreen = !onBack;
  const column = [styles.column, isTablet && styles.columnTablet];
  const [actionHeight, setActionHeight] = useState(0);
  const bottom = isTabScreen ? tabClearance : 0;
  const placement = { bottom };
  const tabInset = isTabScreen || floatingAction
    ? { paddingBottom: bottom + styles.body.paddingBottom + (floatingAction ? actionHeight : 0) }
    : undefined;
  const bodyStyle = [styles.body, contentStyle, tabInset];

  return (
    <View style={styles.root} accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
      {header ?? <AppHeader
        title={title}
        subtitle={subtitle}
        onBack={onBack}
        onMenu={() => {
          void hapticLight();
          navigation.dispatch(DrawerActions.openDrawer());
        }}
        onBell={hideBell ? undefined : () => {
          void hapticLight();
          router.push('/notifications');
        }}
        unread={unread}
        backLabel={t('common.back')}
        menuLabel={t('mobile.openMenu')}
        bellLabel={t('mobile.titleNotifs')}
      />}
      <SafeAreaView style={styles.fill} edges={isTabScreen ? ['left', 'right'] : ['left', 'right', 'bottom']}>
        <View style={[column, styles.fill]}>
          {chrome}
          {scrollable ? (
            <KeyboardAwareScrollView
              ref={scrollRef}
              testID="shell-scroll"
              style={styles.fill}
              contentContainerStyle={bodyStyle}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </KeyboardAwareScrollView>
          ) : (
            <View style={[styles.fill, bodyStyle]}>{children}</View>
          )}
          {footer}
          {floatingAction ? (
            <View
              testID="shell-floating-action"
              style={[styles.floating, placement]}
              pointerEvents="box-none"
              onLayout={event => setActionHeight(event.nativeEvent.layout.height)}
            >
              {floatingAction}
            </View>
          ) : null}
        </View>
      </SafeAreaView>
      {overlay}
    </View>
  );
}

import { DrawerActions } from 'expo-router/react-navigation';
import { router, useIsFocused, useNavigation } from 'expo-router';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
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
  chrome?: ReactNode;
  /** Fixed action area inside the screen safe area and tablet column. */
  footer?: ReactNode;
  scrollRef?: Ref<KeyboardAwareScrollViewRef>;
  scrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Rendered outside the scroll body (sheets, dialogs). */
  overlay?: ReactNode;
  children: ReactNode;
}

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  headerBand: { backgroundColor: theme.colors.card, borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  column: { width: '100%', alignSelf: 'center' },
  columnTablet: { maxWidth: TABLET_CONTENT_MAX },
  fill: { flex: 1 },
  body: { padding: theme.spacing.lg, gap: theme.spacing.lg, paddingBottom: theme.spacing.xl },
}));

export function AppShellScreen({
  title,
  subtitle,
  onBack,
  hideBell = false,
  chrome,
  footer,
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
  const tabInset = isTabScreen ? { paddingBottom: tabClearance + styles.body.paddingBottom } : undefined;
  const bodyStyle = [styles.body, contentStyle, tabInset];

  return (
    <View style={styles.root} accessibilityElementsHidden={!focused} importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
      <SafeAreaView testID="shell-header" style={styles.headerBand} edges={['top', 'left', 'right']}>
        <View style={column}>
          <AppHeader
            title={title}
            subtitle={subtitle}
            onBack={onBack}
            onMenu={() => navigation.dispatch(DrawerActions.openDrawer())}
            onBell={hideBell ? undefined : () => router.push('/notifications')}
            unread={unread}
            backLabel={t('common.back')}
            menuLabel={t('mobile.openMenu')}
            bellLabel={t('mobile.titleNotifs')}
          />
        </View>
      </SafeAreaView>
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
        </View>
      </SafeAreaView>
      {overlay}
    </View>
  );
}

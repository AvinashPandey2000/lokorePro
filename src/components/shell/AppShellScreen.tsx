import { DrawerActions } from 'expo-router/react-navigation';
import { router, useNavigation } from 'expo-router';
import type { ReactNode } from 'react';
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
// Tab screens scroll behind the floating tab bar, so they reserve its height.

export interface AppShellScreenProps {
  title: string;
  subtitle?: string;
  /** Pushed screens get a back button instead of the drawer menu. */
  onBack?: () => void;
  hideBell?: boolean;
  chrome?: ReactNode;
  scrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Rendered outside the scroll body (sheets, dialogs). */
  overlay?: ReactNode;
  children: ReactNode;
}

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  headerBand: { backgroundColor: theme.colors.card, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  column: { width: '100%', alignSelf: 'center' },
  columnTablet: { maxWidth: TABLET_CONTENT_MAX },
  fill: { flex: 1 },
  body: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.xl },
}));

export function AppShellScreen({
  title,
  subtitle,
  onBack,
  hideBell = false,
  chrome,
  scrollable = true,
  contentStyle,
  overlay,
  children,
}: AppShellScreenProps) {
  const styles = useStyles();
  const navigation = useNavigation();
  const { t } = useLocale();
  const isTablet = useIsTablet();
  const unread = useUnreadCount();
  const tabClearance = useTabBarClearance();
  const isTabScreen = !onBack;
  const column = [styles.column, isTablet && styles.columnTablet];
  const bodyStyle = [styles.body, isTabScreen && { paddingBottom: tabClearance }, contentStyle];

  return (
    <SafeAreaView style={styles.root} edges={isTabScreen ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}>
      <View style={styles.headerBand}>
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
      </View>
      <View style={[column, styles.fill]}>
        {chrome}
        {scrollable ? (
          <KeyboardAwareScrollView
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
      </View>
      {overlay}
    </SafeAreaView>
  );
}

import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TABLET_CONTENT_MAX } from '@/constants/layout';
import { useIncreaseCount } from '@/hooks/useIncreaseCount';
import { iconSize, makeStyles } from '@/theme';

import { IconButton } from './IconButton';
import { ThemedText } from './ThemedText';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  /** Left slot: hamburger. Ignored when `onBack` is set. */
  onMenu?: () => void;
  onBack?: () => void;
  /** Right slot: notifications bell. */
  onBell?: () => void;
  unread?: number;
  backLabel: string;
  menuLabel: string;
  bellLabel: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles(theme => ({
  band: {
    backgroundColor: theme.dark ? theme.colors.brandDeep : theme.colors.primary,
    borderBottomLeftRadius: theme.radius.lg,
    borderBottomRightRadius: theme.radius.lg,
  },
  bar: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: TABLET_CONTENT_MAX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  titleWrap: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  spacer: { width: theme.control.iconButton },
  iconButton: { borderRadius: theme.radius.pill, backgroundColor: theme.colors.onBrandSurface },
}));

export function HeaderBand({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return (
    <SafeAreaView testID="shell-header" style={styles.band} edges={['top', 'left', 'right']}>
      <View style={[styles.bar, style]}>{children}</View>
    </SafeAreaView>
  );
}

/** The app shell's top bar. */
export function AppHeader({
  title,
  subtitle,
  onMenu,
  onBack,
  onBell,
  unread = 0,
  backLabel,
  menuLabel,
  bellLabel,
  style,
}: AppHeaderProps) {
  const styles = useStyles();
  const newNotifications = useIncreaseCount(unread);
  return (
    <HeaderBand style={style}>
      {onBack ? (
        <IconButton
          icon="chevronLeft"
          variant="plain"
          color="onBrand"
          glyphSize={iconSize.xl}
          style={styles.iconButton}
          accessibilityLabel={backLabel}
          onPress={onBack}
        />
      ) : onMenu ? (
        <IconButton
          icon="menu"
          variant="plain"
          color="onBrand"
          glyphSize={iconSize.lg}
          style={styles.iconButton}
          accessibilityLabel={menuLabel}
          onPress={onMenu}
        />
      ) : (
        <View style={styles.spacer} />
      )}
      <View style={styles.titleWrap}>
        <ThemedText
          variant="h1"
          align="center"
          color="onBrand"
          accessibilityRole="header"
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText variant="caption" align="center" color="onBrand">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {onBell ? (
        <IconButton
          icon="bell"
          variant="plain"
          color="onBrand"
          glyphSize={iconSize.lg}
          style={styles.iconButton}
          accessibilityLabel={unread > 0 ? `${bellLabel} (${unread})` : bellLabel}
          onPress={onBell}
          badge={unread}
          animation="ring"
          animationTrigger={newNotifications}
        />
      ) : (
        <View style={styles.spacer} />
      )}
    </HeaderBand>
  );
}

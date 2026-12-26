import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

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

const useStyles = makeStyles((theme) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  titleWrap: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  // Single-title screens (no slot on the left) keep the content inset.
  titleInset: { paddingLeft: theme.spacing.sm },
  iconButton: { borderRadius: theme.radius.pill },
}));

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
    <View style={[styles.bar, style]}>
      {onBack ? (
        <IconButton
          icon="chevronLeft"
          variant="plain"
          color="text"
          glyphSize={iconSize.xl}
          style={styles.iconButton}
          accessibilityLabel={backLabel}
          onPress={onBack}
        />
      ) : onMenu ? (
        <IconButton
          icon="menu"
          variant="outlined"
          color="primaryStrong"
          glyphSize={iconSize.lg}
          style={styles.iconButton}
          accessibilityLabel={menuLabel}
          onPress={onMenu}
        />
      ) : null}
      <View style={[styles.titleWrap, !onBack && !onMenu && styles.titleInset]}>
        <ThemedText variant="h2" accessibilityRole="header" maxFontSizeMultiplier={1.4}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText variant="caption" color="textMuted" maxFontSizeMultiplier={1.6}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {onBell ? (
        <IconButton
          icon="bell"
          variant="outlined"
          color="primaryStrong"
          glyphSize={iconSize.lg}
          style={styles.iconButton}
          accessibilityLabel={unread > 0 ? `${bellLabel} (${unread})` : bellLabel}
          onPress={onBell}
          badge={unread}
          animation="ring"
          animationTrigger={newNotifications}
        />
      ) : null}
    </View>
  );
}

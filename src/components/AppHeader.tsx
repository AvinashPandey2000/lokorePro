import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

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
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  titleWrap: { flex: 1, minWidth: 0 },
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
  return (
    <View style={[styles.bar, style]}>
      {onBack ? (
        <IconButton icon="chevronLeft" accessibilityLabel={backLabel} onPress={onBack} />
      ) : onMenu ? (
        <IconButton icon="menu" accessibilityLabel={menuLabel} onPress={onMenu} />
      ) : null}
      <View style={styles.titleWrap}>
        <ThemedText variant="title" accessibilityRole="header" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText variant="caption" color="textMuted" numberOfLines={1}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {onBell ? (
        <IconButton
          icon="bell"
          accessibilityLabel={unread > 0 ? `${bellLabel} (${unread})` : bellLabel}
          onPress={onBell}
          dot={unread > 0}
        />
      ) : null}
    </View>
  );
}

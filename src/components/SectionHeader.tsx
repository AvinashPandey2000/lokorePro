import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { ThemedText } from './ThemedText';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional short right-aligned link ("See all"). */
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  block: { gap: 2, marginBottom: theme.spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  title: { flex: 1, minWidth: 0 },
  action: {
    paddingVertical: 6,
    maxWidth: '45%',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
}));

// The link is visually compact; the slop keeps its touch target at 44pt.
const ACTION_HIT_SLOP = { top: 8, bottom: 8, left: 12, right: 12 };

export function SectionHeader({ title, subtitle, actionLabel, onActionPress, style }: SectionHeaderProps) {
  const styles = useStyles();
  return (
    <View style={[styles.block, style]}>
      <View style={styles.row}>
        <ThemedText variant="title" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        {actionLabel && onActionPress ? (
          <Pressable onPress={onActionPress} accessibilityRole="button" hitSlop={ACTION_HIT_SLOP} style={styles.action}>
            <ThemedText variant="label" weight="semibold" color="primary" numberOfLines={1}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {subtitle ? (
        <ThemedText variant="caption" color="textMuted">
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

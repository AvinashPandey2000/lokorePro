import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { Icon } from './Icon';
import { ThemedText } from './ThemedText';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Additional labelled facts between the title and subtitle. */
  details?: ReactNode;
  /** Left slot — usually an Avatar or IconTile. */
  leading?: ReactNode;
  /** Right slot before the chevron — usually a Badge or Switch. */
  trailing?: ReactNode;
  /** Short right-aligned meta text (e.g. a time). */
  meta?: string;
  showChevron?: boolean;
  onPress?: () => void;
  /** Hide the bottom divider (last row in a card). */
  last?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.control.iconButton,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  pressed: { opacity: theme.opacity.pressed },
  leading: { flexShrink: 0 },
  body: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  meta: { flexShrink: 0, maxWidth: '36%' },
  trailing: { flexShrink: 1, maxWidth: '45%', alignItems: 'flex-end' },
}));

export function ListRow({
  title,
  subtitle,
  details,
  leading,
  trailing,
  meta,
  showChevron = false,
  onPress,
  last = false,
  accessibilityHint,
  style,
}: ListRowProps) {
  const styles = useStyles();
  const content = (
    <>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.body}>
        <ThemedText weight="semibold" numberOfLines={2}>
          {title}
        </ThemedText>
        {details}
        {subtitle ? (
          <ThemedText variant="label" weight="regular" color="textMuted">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {meta ? (
        <ThemedText variant="caption" weight="medium" color="textBody" align="right" style={styles.meta}>
          {meta}
        </ThemedText>
      ) : null}
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      {showChevron ? <Icon name="chevronRight" size={20} color="textSubtle" /> : null}
    </>
  );
  const rowStyle = [styles.row, !last && styles.divider, style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={details ? undefined : subtitle ? `${title}, ${subtitle}` : title}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={rowStyle}>{content}</View>;
}

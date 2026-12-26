import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import type { IconTileTone } from './IconTile';
import { ThemedText } from './ThemedText';

export interface InfoRowProps {
  icon: IconName;
  label: string;
  value: string;
  tone?: IconTileTone;
  /** Hide the bottom divider (last row in a group). */
  last?: boolean;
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
  text: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
}));

/**
 * One labelled fact (time, site, fee, practitioner…) on detail screens and
 * sheets. Label sits above the value so long French values wrap in full
 * instead of being squeezed beside the label; read as "label: value".
 */
export function InfoRow({ icon, label, value, tone = 'brand', last = false, style }: InfoRowProps) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.row, !last && styles.divider, style]}>
      <IconTile icon={icon} tone={tone} size={40} />
      <View style={styles.text}>
        <ThemedText variant="caption" color="textMuted">
          {label}
        </ThemedText>
        <ThemedText weight="semibold">{value}</ThemedText>
      </View>
    </View>
  );
}

import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';
import type { ColorRole } from '@/theme';

import { Card } from './Card';
import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import type { IconTileTone } from './IconTile';
import { ThemedText } from './ThemedText';

export interface StatCardProps {
  icon: IconName;
  value: string | number;
  label: string;
  /** e.g. "+12%". */
  delta?: string;
  deltaTone?: 'up' | 'down' | 'flat';
  tone?: IconTileTone;
  /** Icon and value share a row above the label. */
  compact?: boolean;
  /** Entrance stagger position (see Card). */
  reveal?: number | false;
  style?: StyleProp<ViewStyle>;
}

const DELTA_COLORS: Record<NonNullable<StatCardProps['deltaTone']>, ColorRole> = {
  up: 'primaryStrong',
  down: 'danger',
  flat: 'textMuted',
};

const useStyles = makeStyles((theme) => ({
  compactCard: { padding: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  rowCompact: { justifyContent: 'flex-start', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  compactValue: { flexShrink: 1 },
}));

export function StatCard({ icon, value, label, delta, deltaTone = 'up', tone = 'brand', compact = false, reveal, style }: StatCardProps) {
  const styles = useStyles();
  return (
    <Card elevated reveal={reveal} style={[compact && styles.compactCard, style]}>
      <View
        style={[styles.row, compact && styles.rowCompact]}
        accessible
        accessibilityLabel={`${label}: ${value}${delta ? `, ${delta}` : ''}`}
      >
        <IconTile icon={icon} tone={tone} size={34} />
        {compact ? (
          <ThemedText variant="h2" weight="extrabold" style={styles.compactValue} numberOfLines={1}>
            {value}
          </ThemedText>
        ) : null}
        {delta ? (
          <ThemedText variant="label" color={DELTA_COLORS[deltaTone]}>
            {delta}
          </ThemedText>
        ) : null}
      </View>
      {!compact ? (
        <ThemedText variant="h1" numberOfLines={1}>
          {value}
        </ThemedText>
      ) : null}
      <ThemedText variant="caption" color="textMuted">
        {label}
      </ThemedText>
    </Card>
  );
}

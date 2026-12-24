import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { Badge } from './Badge';
import type { BadgeTone } from './Badge';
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

const DELTA_TONES: Record<NonNullable<StatCardProps['deltaTone']>, BadgeTone> = {
  up: 'info',
  down: 'danger',
  flat: 'neutral',
};

const useStyles = makeStyles((theme) => ({
  card: { padding: 14, gap: 10 },
  compactCard: { padding: theme.spacing.md, gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  values: { gap: 2 },
  rowCompact: { justifyContent: 'flex-start', gap: theme.spacing.sm },
  compactValue: { flexShrink: 1 },
}));

export function StatCard({ icon, value, label, delta, deltaTone = 'up', tone = 'brand', compact = false, reveal, style }: StatCardProps) {
  const styles = useStyles();
  return (
    <Card elevated reveal={reveal} style={[styles.card, compact && styles.compactCard, style]}>
      <View
        style={[styles.row, compact && styles.rowCompact]}
        accessible
        accessibilityLabel={`${label}: ${value}${delta ? `, ${delta}` : ''}`}
      >
        <IconTile icon={icon} tone={tone} size={36} />
        {compact ? (
          <ThemedText variant="h2" weight="extrabold" style={styles.compactValue} numberOfLines={1}>
            {value}
          </ThemedText>
        ) : null}
        {delta ? <Badge label={delta} tone={DELTA_TONES[deltaTone]} /> : null}
      </View>
      <View style={styles.values}>
        {!compact ? (
          <ThemedText variant="h1" numberOfLines={1}>
            {value}
          </ThemedText>
        ) : null}
        <ThemedText variant="caption" color="textMuted">
          {label}
        </ThemedText>
      </View>
    </Card>
  );
}

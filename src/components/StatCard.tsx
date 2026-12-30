import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { Badge } from './Badge';
import type { BadgeTone } from './Badge';
import { Card } from './Card';
import { Icon } from './Icon';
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
  onPress?: () => void;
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
  card: { padding: theme.spacing.lg, gap: theme.spacing.md, flexGrow: 1 },
  compactCard: { padding: theme.spacing.md, gap: theme.spacing.sm },
  row: { flexWrap: 'wrap', gap: theme.spacing.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  values: { gap: theme.spacing.xs },
  rowCompact: { justifyContent: 'flex-start', gap: theme.spacing.sm },
  arrow: { marginLeft: 'auto' },
  compactValue: { flexShrink: 1 },
}));

export function StatCard({ icon, value, label, delta, deltaTone = 'up', tone = 'brand', compact = false, reveal, style, onPress }: StatCardProps) {
  const styles = useStyles();
  const summary = `${label}: ${value}${delta ? `, ${delta}` : ''}`;
  return (
    <Card elevated reveal={reveal} style={[styles.card, compact && styles.compactCard, style]}
      onPress={onPress} accessibilityLabel={summary}>
      <View
        style={[styles.row, compact && styles.rowCompact]}
        accessible={!onPress}
        accessibilityLabel={onPress ? undefined : summary}
      >
        <IconTile icon={icon} tone={tone} size={36} />
        {compact ? (
          <ThemedText variant={onPress ? 'h1' : 'h2'} style={styles.compactValue} numberOfLines={1}>
            {value}
          </ThemedText>
        ) : null}
        {onPress ? <Icon name="chevronRight" style={styles.arrow} color="primaryStrong" /> : null}
        {delta ? <Badge label={delta} tone={DELTA_TONES[deltaTone]} /> : null}
      </View>
      <View style={styles.values}>
        {!compact ? (
          <ThemedText variant="display" accessibilityRole="header" numberOfLines={1}>
            {value}
          </ThemedText>
        ) : null}
        <ThemedText variant="subtext" weight={onPress ? 'semibold' : undefined} color="textMuted">
          {label}
        </ThemedText>
      </View>
    </Card>
  );
}

import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { ThemedText } from './ThemedText';

export interface MiniBar {
  label: string;
  value: number;
}

export interface MiniBarsProps {
  data: readonly MiniBar[];
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/** Room left for the value and label rows above/below each bar. */
const LABEL_SPACE = 40;
const MIN_BAR = 4;

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: theme.spacing.xs },
  bar: { width: '68%', borderRadius: theme.radius.sm, backgroundColor: theme.colors.primary },
}));

/** A compact weekly bar chart drawn from Views. */
export function MiniBars({ data, height = 120, style }: MiniBarsProps) {
  const styles = useStyles();
  const max = Math.max(1, ...data.map((item) => item.value));
  const summary = data.map((item) => `${item.label} ${item.value}`).join(', ');
  return (
    <View style={[styles.row, { height }, style]} accessible accessibilityRole="image" accessibilityLabel={summary}>
      {data.map((item) => (
        <View key={item.label} style={styles.col}>
          <ThemedText variant="caption" weight="bold" color="primary" maxFontSizeMultiplier={1.2}>
            {item.value}
          </ThemedText>
          <View style={[styles.bar, { height: Math.max(MIN_BAR, (item.value / max) * (height - LABEL_SPACE)) }]} />
          <ThemedText variant="caption" weight="medium" color="textMuted" maxFontSizeMultiplier={1.2}>
            {item.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles, textScaling, useTheme } from '@/theme';

import { ThemedText } from './ThemedText';

export interface MiniBar {
  label: string;
  value: number;
}

export interface MiniBarsProps {
  data: readonly MiniBar[];
  height?: number;
  /** The emphasised bar (today): brand gradient fill and a bold primary label. */
  highlightIndex?: number;
  style?: StyleProp<ViewStyle>;
}

const MIN_BAR = 4;

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: theme.spacing.xs },
  bar: { width: '100%', borderRadius: theme.radius.sm, backgroundColor: theme.colors.surfaceMuted, overflow: 'hidden' },
}));

/** A compact weekly bar chart drawn from Views. */
export function MiniBars({ data, height = 120, highlightIndex, style }: MiniBarsProps) {
  const theme = useTheme();
  const styles = useStyles();
  const labelSpace = 2 * (theme.typography.caption.lineHeight * textScaling.maxFontSizeMultiplier + theme.spacing.xs);
  const max = Math.max(1, ...data.map((item) => item.value));
  const summary = data.map((item) => `${item.label} ${item.value}`).join(', ');
  return (
    <View style={[styles.row, { minHeight: height }, style]} accessible accessibilityRole="image" accessibilityLabel={summary}>
      {data.map((item, index) => {
        const highlighted = index === highlightIndex;
        return (
          <View key={item.label} style={styles.col}>
            <ThemedText variant="caption" weight="semibold" color="textBody">
              {item.value}
            </ThemedText>
            <View style={[styles.bar, { height: Math.max(MIN_BAR, (item.value / max) * (height - labelSpace)) }]}>
              {highlighted ? (
                <LinearGradient testID="minibar-highlight" colors={[theme.colors.brandBright, theme.colors.primary]} style={{ flex: 1 }} />
              ) : null}
            </View>
            <ThemedText
              variant="caption"
              weight={highlighted ? 'bold' : 'regular'}
              color={highlighted ? 'primary' : 'textMuted'}
            >
              {item.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

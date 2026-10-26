import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import type { DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { makeStyles } from '@/theme';

const PULSE_MS = 900;

const useStyles = makeStyles((theme) => ({
  block: { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radius.sm },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  lines: { flex: 1, gap: theme.spacing.sm },
  list: { gap: theme.spacing.md },
}));

export function SkeletonBlock({ width = '100%', height = 14, round = false }: { width?: DimensionValue; height?: number; round?: boolean }) {
  const styles = useStyles();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reducedMotion) opacity.set(withRepeat(withTiming(0.45, { duration: PULSE_MS }), -1, true));
  }, [opacity, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.block, { width, height }, round && { borderRadius: height / 2 }, animated]} />;
}

/** Initial-load placeholder shaped like the list cards it stands in for. */
export function SkeletonList({ rows = 4, cards = 2 }: { rows?: number; cards?: number }) {
  const styles = useStyles();
  const { t } = useTranslation();
  return (
    <View style={styles.list} accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')} accessibilityState={{ busy: true }}>
      {Array.from({ length: cards }, (_, card) => (
        <View key={card} style={styles.card}>
          <SkeletonBlock width="40%" height={16} />
          {Array.from({ length: rows }, (_, row) => (
            <View key={row} style={styles.row}>
              <SkeletonBlock width={40} height={40} round />
              <View style={styles.lines}>
                <SkeletonBlock width="70%" />
                <SkeletonBlock width="45%" height={11} />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

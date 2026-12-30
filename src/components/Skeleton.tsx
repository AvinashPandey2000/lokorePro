import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { FluidGrid } from './FluidGrid';
import { makeStyles } from '@/theme';

const useStyles = makeStyles(theme => ({
  block: { backgroundColor: theme.colors.border, borderRadius: theme.radius.sm },
  card: {
    backgroundColor: theme.colors.surface,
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

// One animation and one screen-reader announcement per loading region.
function SkeletonPulse({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (reducedMotion) {
      opacity.set(1);
      return;
    }
    opacity.set(withRepeat(withTiming(0.52, { duration: 850 }), -1, true));
    return () => cancelAnimation(opacity);
  }, [opacity, reducedMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      style={[styles.list, animated]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      accessibilityState={{ busy: true }}
      pointerEvents="none"
    >
      {children}
    </Animated.View>
  );
}

export function SkeletonBlock({
  width = '100%',
  height = 14,
  round = false,
}: {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
}) {
  const styles = useStyles();
  const size = { width, height, ...(round ? { borderRadius: height / 2 } : {}) };
  return <View style={[styles.block, size]} />;
}

export type SkeletonLayout =
  | 'list'
  | 'people'
  | 'choices'
  | 'visit'
  | 'agenda'
  | 'details'
  | 'profile'
  | 'settings'
  | 'dashboard'
  | 'schedule'
  | 'field'
  | 'stats'
  | 'today'
  | 'line'
  | 'document';

function PlaceholderRow({ layout }: { layout: SkeletonLayout }) {
  const styles = useStyles();
  const timed = layout === 'agenda' || layout === 'visit';
  const size = timed ? 54 : 40;
  return (
    <View style={styles.row}>
      <SkeletonBlock
        width={size}
        height={timed ? 28 : size}
        round={layout === 'people' || layout === 'profile'}
      />
      <View style={styles.lines}>
        <SkeletonBlock width="70%" height={16} />
        {layout !== 'choices' && <SkeletonBlock width="45%" height={12} />}
      </View>
      {layout === 'settings' ? (
        <SkeletonBlock width={42} height={24} round />
      ) : layout === 'choices' || layout === 'people' ? (
        <SkeletonBlock width={10} height={16} />
      ) : null}
    </View>
  );
}

function Grid({ columns, rows, height }: { columns: number; rows: number; height: number }) {
  const styles = useStyles();
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: columns }, (_, column) => (
            <View key={column} testID="skeleton-cell" style={styles.lines}>
              <SkeletonBlock height={height} />
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

export function SlotSkeleton({ columns }: { columns: 2 | 3 | 4 }) {
  const styles = useStyles();
  return (
    <SkeletonPulse>
      <View style={styles.card}>
        <SkeletonBlock width="42%" height={20} />
        <Grid columns={columns} rows={2} height={44} />
      </View>
      <SkeletonBlock height={56} />
      <SkeletonBlock height={56} />
    </SkeletonPulse>
  );
}

interface Props {
  layout?: SkeletonLayout;
  rows?: number;
  cards?: number;
}

function Stats({ count = 4 }: { count?: number }) {
  return (
    <FluidGrid tabletCols={count === 2 ? 2 : 4}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} testID="skeleton-cell">
          <SkeletonBlock height={80} />
        </View>
      ))}
    </FluidGrid>
  );
}

function Placeholder({ layout = 'list', rows, cards }: Props) {
  const styles = useStyles();
  if (layout === 'line') return <SkeletonBlock width="65%" height={18} />;
  if (layout === 'stats') return <Stats />;
  if (layout === 'today')
    return (
      <>
        <Stats count={2} />
        <View style={styles.card}>
          <PlaceholderRow layout="visit" />
        </View>
      </>
    );
  if (layout === 'field') return <SkeletonBlock height={52} />;
  if (layout === 'document')
    return (
      <View style={styles.card}>
        <SkeletonBlock width="68%" height={24} />
        {Array.from({ length: 12 }, (_, i) => (
          <SkeletonBlock key={i} width={i % 4 === 3 ? '60%' : '100%'} />
        ))}
      </View>
    );
  const single = ['agenda', 'people', 'choices', 'visit'].includes(layout);
  const count = cards ?? (layout === 'visit' ? 1 : single ? 3 : layout === 'list' ? 2 : 1);
  return (
    <>
      {layout === 'dashboard' && <Stats />}
      {layout === 'schedule' && <Grid columns={5} rows={1} height={66} />}
      {layout === 'profile' && (
        <View style={styles.card}>
          <PlaceholderRow layout="profile" />
        </View>
      )}
      {Array.from({ length: count }, (_, card) => (
        <View key={card} style={styles.card}>
          {!single && <SkeletonBlock width="40%" height={16} />}
          {Array.from({ length: rows ?? (single ? 1 : 4) }, (_, row) => (
            <PlaceholderRow key={row} layout={layout} />
          ))}
        </View>
      ))}
    </>
  );
}

export function SkeletonList(props: Props) {
  return (
    <SkeletonPulse>
      <Placeholder {...props} />
    </SkeletonPulse>
  );
}

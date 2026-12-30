import { Children } from 'react';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles } from '@/theme';

type Cols = 1 | 2 | 3 | 4;

export interface FluidGridProps {
  children: ReactNode;
  /** Columns on phone. Default 2. */
  phoneCols?: Cols;
  /** Columns on tablet. Default 4. */
  tabletCols?: Cols;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, width: '100%' },
  // flexBasis slightly under the exact fraction leaves room for the gaps.
  1: { flexGrow: 1, minWidth: 0, flexBasis: '100%' },
  2: { flexGrow: 1, minWidth: 0, flexBasis: '47%' },
  3: { flexGrow: 1, minWidth: 0, flexBasis: '30%' },
  4: { flexGrow: 1, minWidth: 0, flexBasis: '23%' },
}));

/** 2-up on phone, 4-up on tablet (overridable). Children should be width 100%. */
export function FluidGrid({ children, phoneCols = 2, tabletCols = 4, style }: FluidGridProps) {
  const styles = useStyles();
  const isTablet = useIsTablet();
  const { width, fontScale } = useWindowDimensions();
  const readableWidth = width / Math.max(1, fontScale);
  const cols = isTablet ? tabletCols : phoneCols;
  // Keep two columns on compact phones. Reflow when larger text needs extra room.
  const itemStyle = styles[readableWidth < 320 ? 1 : readableWidth < 600 && cols > 2 ? 2 : cols];
  return (
    <View style={[styles.grid, style]}>
      {Children.map(children, (child) => (child === null || child === false ? null : <View style={itemStyle}>{child}</View>))}
    </View>
  );
}

import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { makeStyles } from '@/theme';

import type { IconName } from './Icon';
import { IconTile } from './IconTile';
import { fadeEntering } from './reveal';
import { ThemedText } from './ThemedText';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  /** At most one action (DESIGN_RULES §9). */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  wrap: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  tile: { marginBottom: theme.spacing.xs },
  action: { marginTop: theme.spacing.md, alignSelf: 'stretch' },
}));

export function EmptyState({ icon = 'list', title, message, action, style }: EmptyStateProps) {
  const styles = useStyles();
  return (
    <Animated.View entering={fadeEntering()} style={[styles.wrap, style]}>
      <Animated.View entering={ZoomIn.springify().damping(14).reduceMotion(ReduceMotion.System)} style={styles.tile}>
        <IconTile icon={icon} tone="muted" size={56} round />
      </Animated.View>
      <ThemedText variant="title" color="textBody" align="center">
        {title}
      </ThemedText>
      {message ? (
        <ThemedText color="textMuted" align="center">
          {message}
        </ThemedText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </Animated.View>
  );
}

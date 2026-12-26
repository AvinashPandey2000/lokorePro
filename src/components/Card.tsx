import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { makeStyles } from '@/theme';

import { PressableScale } from './PressableScale';
import { fadeEntering, revealEntering } from './reveal';

export interface CardProps {
  children: ReactNode;
  /** Standard 16pt inset. Pass false for edge-to-edge list cards. */
  padded?: boolean;
  elevated?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /**
   * Position among sibling cards; staggers the entrance. Pass `false` for
   * cards that must appear instantly (inside sheets, nested in another card).
   */
  reveal?: number | false;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    width: '100%',
  },
  padded: { padding: theme.spacing.lg },
  elevated: theme.shadow.card,
  pressed: { opacity: theme.opacity.pressed },
}));

export function Card({ children, padded = true, elevated = false, onPress, accessibilityLabel, reveal = 0, style }: CardProps) {
  const styles = useStyles();
  const cardStyle = [styles.card, padded && styles.padded, elevated && styles.elevated, style];
  // PressableScale already owns transform, so interactive cards only fade in.
  const entering = reveal === false ? undefined : onPress ? fadeEntering(reveal) : revealEntering(reveal);
  if (onPress) {
    return (
      <PressableScale
        scale="card"
        entering={entering}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
      >
        {children}
      </PressableScale>
    );
  }
  return (
    <Animated.View entering={entering} style={cardStyle}>
      {children}
    </Animated.View>
  );
}

import { Image } from 'expo-image';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/theme';

interface Props {
  source: number;
  page: number;
  progress: SharedValue<number>;
  height: number;
  reducedMotion: boolean;
}

const useStyles = makeStyles((theme) => ({
  frame: { width: '100%', marginBottom: theme.spacing.sm },
  image: { width: '100%', height: '100%' },
}));

export function SlideIllustration({ source, page, progress, height, reducedMotion }: Props) {
  const styles = useStyles();
  const theme = useTheme();
  const animatedStyle = useAnimatedStyle(() => {
    // Distance follows the finger in either direction, including cancelled swipes.
    const distance = reducedMotion ? 0 : Math.min(1, Math.abs(progress.value - page));
    return {
      opacity: 1 - distance,
      transform: [
        { translateY: distance * theme.motion.enterOffset * 2 },
        { scale: 1 - distance * 0.32 },
      ],
    };
  });

  return (
    <Animated.View testID={`intro-illustration-${page}`} style={[styles.frame, { height }, animatedStyle]}>
      <Image source={source} style={styles.image} contentFit="contain" accessible={false} />
    </Animated.View>
  );
}

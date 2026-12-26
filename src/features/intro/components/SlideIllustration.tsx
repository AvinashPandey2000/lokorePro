import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { ThemedText } from '@/components/ThemedText';
import { makeStyles, useTheme } from '@/theme';

interface Props {
  source: number;
  title: string;
  description: string;
  page: number;
  progress: SharedValue<number>;
  height: number;
  reducedMotion: boolean;
}

const useStyles = makeStyles((theme) => ({
  frame: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', height: '100%', aspectRatio: 1, borderRadius: theme.radius.pill, overflow: 'hidden' },
  fade: { position: 'absolute', bottom: -theme.spacing.xs, width: '100%', height: '15%' },
  copy: { gap: theme.spacing.md },
  image: { width: '100%', height: '100%' },
}));

export function SlideIllustration({ source, title, description, page, progress, height, reducedMotion }: Props) {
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

  const copyStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : Math.max(0, 1 - Math.abs(progress.value - page)),
  }));
  const { card, primarySoft } = theme.colors;
  return (
    <>
      <Animated.View testID={`intro-illustration-${page}`} style={[styles.frame, { height }, animatedStyle]}>
        <LinearGradient colors={[primarySoft, card]} style={styles.halo} />
        <Image source={source} style={styles.image} contentFit="contain" accessible={false} />
        <LinearGradient colors={[`${card}00`, card]} locations={[0, 0.85]} style={styles.fade} />
      </Animated.View>
      <Animated.View style={[styles.copy, copyStyle]}>
        <ThemedText variant="h1" align="center">{title}</ThemedText>
        <ThemedText variant="bodyLg" color="textMuted" align="center">{description}</ThemedText>
      </Animated.View>
    </>
  );
}

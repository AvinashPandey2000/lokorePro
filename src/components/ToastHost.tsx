import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TIMING } from '@/constants/timings';
import { dismissToast, subscribeToToasts } from '@/core/feedback/toast';
import type { Toast, ToastTone } from '@/core/feedback/toast';
import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import type { IconAnimation } from './AnimatedIcon';
import { GlassSurface } from './GlassSurface';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

const TONES: Record<ToastTone, { icon: IconName; fg: ColorRole; bg: ColorRole; animation: IconAnimation }> = {
  success: { icon: 'checkCircle', fg: 'primaryStrong', bg: 'successSurface', animation: 'pop' },
  info: { icon: 'info', fg: 'primaryStrong', bg: 'infoSurface', animation: 'pop' },
  warning: { icon: 'warningTriangle', fg: 'warning', bg: 'warningSurface', animation: 'shake' },
  danger: { icon: 'alertCircle', fg: 'danger', bg: 'dangerSurface', animation: 'shake' },
};

const useStyles = makeStyles((theme) => ({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: theme.spacing.lg },
  // The glass clips to its radius, so the shadow lives on this wrapper.
  shadow: { width: '100%', maxWidth: 520, borderRadius: theme.radius.lg, ...theme.shadow.floating },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  iconWrap: {
    width: theme.control.iconButton - theme.spacing.sm,
    height: theme.control.iconButton - theme.spacing.sm,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
}));

/**
 * Renders the head of the toast queue at the top of the screen (clear of the
 * primary action and keyboard), one at a time for ~3 seconds; tap dismisses.
 */
export function ToastHost() {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<readonly Toast[]>([]);
  const current = queue[0];

  useEffect(() => subscribeToToasts(setQueue), []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => dismissToast(current.id), TIMING.TOAST_MS);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) return null;
  const tone = TONES[current.tone];

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + theme.spacing.sm }]}>
      <Animated.View
        key={current.id}
        entering={FadeInUp.springify().damping(18).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutUp.duration(theme.motion.duration.base).reduceMotion(ReduceMotion.System)}
        style={styles.shadow}
      >
        <Pressable
          onPress={() => dismissToast(current.id)}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={current.message ? `${current.title}. ${current.message}` : current.title}
        >
          <GlassSurface style={styles.toast}>
            <View style={[styles.iconWrap, { backgroundColor: theme.colors[tone.bg] }]}>
              <AnimatedIcon animation={tone.animation} playOnMount name={tone.icon} size={theme.iconSize.md} color={tone.fg} filled />
            </View>
            <View style={styles.body}>
              <ThemedText weight="semibold" color="text">
                {current.title}
              </ThemedText>
              {current.message ? <ThemedText variant="caption" color="textBody">{current.message}</ThemedText> : null}
            </View>
          </GlassSurface>
        </Pressable>
      </Animated.View>
    </View>
  );
}

import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TIMING } from '@/constants/timings';
import { dismissToast, subscribeToToasts } from '@/core/feedback/toast';
import type { Toast, ToastTone } from '@/core/feedback/toast';
import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';
import { ThemedText } from './ThemedText';

const TONES: Record<ToastTone, { icon: IconName; fg: ColorRole; bg: ColorRole }> = {
  success: { icon: 'checkCircle', fg: 'primaryStrong', bg: 'successSurface' },
  info: { icon: 'info', fg: 'primaryStrong', bg: 'infoSurface' },
  warning: { icon: 'warningTriangle', fg: 'warning', bg: 'warningSurface' },
  danger: { icon: 'alertCircle', fg: 'danger', bg: 'dangerSurface' },
};

const useStyles = makeStyles((theme) => ({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: theme.spacing.lg },
  toast: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.floating,
  },
  body: { flex: 1, gap: 2 },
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
      <Animated.View key={current.id} entering={FadeInUp} exiting={FadeOutUp} style={{ width: '100%', alignItems: 'center' }}>
        <Pressable
          onPress={() => dismissToast(current.id)}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={current.message ? `${current.title}. ${current.message}` : current.title}
          style={[styles.toast, { backgroundColor: theme.colors[tone.bg] }]}
        >
          <Icon name={tone.icon} size={20} color={tone.fg} />
          <View style={styles.body}>
            <ThemedText weight="semibold" color={tone.fg}>
              {current.title}
            </ThemedText>
            {current.message ? <ThemedText color="textBody">{current.message}</ThemedText> : null}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

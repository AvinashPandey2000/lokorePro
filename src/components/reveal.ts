import { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { motion } from '@/theme';

/**
 * The one content-entrance animation: a short fade-and-rise when a card or
 * section mounts (skeleton → content, filter change). Siblings pass their
 * index to stagger; the stagger is capped so long lists never wait. Honours
 * the system Reduce Motion setting.
 */
export const revealEntering = (index = 0) =>
  FadeInDown.duration(motion.duration.slow)
    .delay(Math.min(index, motion.staggerMax) * motion.stagger)
    .withInitialValues({ transform: [{ translateY: motion.enterOffset }] })
    .reduceMotion(ReduceMotion.System);

/** Opacity-only entrance for elements that must not move (banners, empty states). */
export const fadeEntering = () => FadeIn.duration(motion.duration.base).reduceMotion(ReduceMotion.System);

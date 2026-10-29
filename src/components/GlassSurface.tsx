import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { makeStyles, useTheme } from '@/theme';

// The app's one translucent surface (DESIGN_RULES §2b), picked per platform:
//
//  - iOS 26+: native Liquid Glass (expo-glass-effect). `isGlassEffectAPIAvailable`
//    guards early iOS 26 betas that crash without the API.
//  - iOS < 26: a system-material blur (expo-blur) with a light frost for
//    contrast.
//  - Android: a tonal, near-opaque surface. expo-blur only blurs on Android
//    when every surface registers a BlurTargetView over the whole screen; a
//    Material-style elevated surface is the platform convention and keeps
//    text readable without that GPU cost.
//  - Reduce Transparency (iOS): fully opaque card fill.
//
// The caller's style must include `overflow: 'hidden'` and a radius: blur
// views ignore borderRadius on their own.

export type GlassVariant = 'regular' | 'clear';
export type GlassMode = 'liquid' | 'blur' | 'tonal' | 'opaque';

export interface GlassSurfaceProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: GlassVariant;
  /** Native glass reacts to touch (iOS 26+). */
  interactive?: boolean;
  /** A theme-resolved tint for native glass. */
  tintColor?: string;
  testID?: string;
}

const BLUR_INTENSITY = 40;

const useStyles = makeStyles((theme) => ({
  border: { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.glassBorder },
  frost: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.card, opacity: 0.6 },
  tonal: { backgroundColor: theme.colors.card },
  tonalFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.primarySoft, opacity: 0.35 },
  opaque: { backgroundColor: theme.colors.card, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border },
}));

/** Which rendering path a glass surface takes on this device. Pure for tests. */
export const resolveGlassMode = ({
  os,
  liquidAvailable,
  reduceTransparency,
}: {
  os: string;
  liquidAvailable: boolean;
  reduceTransparency: boolean;
}): GlassMode => {
  if (reduceTransparency) return 'opaque';
  if (os === 'ios') return liquidAvailable ? 'liquid' : 'blur';
  return 'tonal';
};

const nativeLiquidGlass = (): boolean => {
  try {
    return isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  } catch {
    return false;
  }
};

export function GlassSurface({ children, style, variant = 'regular', interactive = false, tintColor, testID }: GlassSurfaceProps) {
  const theme = useTheme();
  const styles = useStyles();
  const reduceTransparency = useReduceTransparency();
  const mode = resolveGlassMode({ os: Platform.OS, liquidAvailable: nativeLiquidGlass(), reduceTransparency });

  if (mode === 'liquid') {
    return (
      <GlassView
        testID={testID}
        glassEffectStyle={variant}
        isInteractive={interactive}
        tintColor={tintColor}
        colorScheme={theme.dark ? 'dark' : 'light'}
        style={[styles.border, style]}
      >
        {children}
      </GlassView>
    );
  }
  if (mode === 'blur') {
    return (
      <BlurView
        testID={testID}
        intensity={BLUR_INTENSITY}
        tint={theme.dark ? 'systemThinMaterialDark' : 'systemThinMaterialLight'}
        style={[styles.border, style]}
      >
        <View pointerEvents="none" style={styles.frost} />
        {children}
      </BlurView>
    );
  }
  if (mode === 'tonal') {
    return (
      <View testID={testID} style={[styles.tonal, styles.border, style]}>
        <View pointerEvents="none" style={styles.tonalFill} />
        {children}
      </View>
    );
  }
  return (
    <View testID={testID} style={[style, styles.opaque]}>
      {children}
    </View>
  );
}

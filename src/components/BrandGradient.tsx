import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

// The navy brand panel from the v2 design. RN has no radial gradient or blur,
// so each soft glow is faked with concentric translucent circles: overlapping
// alpha accumulates toward the centre and reads as a falloff.

const GRADIENT_LOCATIONS = [0, 0.42, 0.88, 1] as const;
const GRADIENT_START = { x: 0.28, y: 0 };
const GRADIENT_END = { x: 0.72, y: 1 };

interface GlowProps {
  size: number;
  rings?: number;
  color: string;
  top?: DimensionValue;
  bottom?: DimensionValue;
  left?: DimensionValue;
  right?: DimensionValue;
}

function Glow({ size, rings = 6, color, ...position }: GlowProps) {
  return (
    <View pointerEvents="none" style={[styles.glowWrap, position, { width: size, height: size }]}>
      {Array.from({ length: rings }, (_, index) => {
        const diameter = size * (1 - index / rings);
        return (
          <View
            key={index}
            style={[styles.ring, { width: diameter, height: diameter, borderRadius: diameter / 2, backgroundColor: color, opacity: 0.35 }]}
          />
        );
      })}
    </View>
  );
}

export function BrandGradient({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const glow = theme.colors.onBrandSurface;
  return (
    <LinearGradient
      colors={theme.colors.brandGradient}
      locations={GRADIENT_LOCATIONS}
      start={GRADIENT_START}
      end={GRADIENT_END}
      style={[styles.fill, style]}
    >
      <Glow color={glow} size={520} top={-176} right={-144} />
      <Glow color={glow} size={420} top="34%" left={-160} rings={5} />
      <Glow color={glow} size={520} bottom={-208} left="8%" />
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  glowWrap: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
});

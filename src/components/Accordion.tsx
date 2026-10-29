import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';

import { makeStyles } from '@/theme';

import { Icon } from './Icon';
import { ThemedText } from './ThemedText';

// Expand/collapse section — replaces the legacy AppAccordion. The body is
// measured once laid out, then its height animates (instantly under Reduce Motion).

export interface AccordionProps {
  title: string;
  children: ReactNode;
  initiallyExpanded?: boolean;
  durationMs?: number;
}

const useStyles = makeStyles((theme) => ({
  container: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    overflow: 'hidden',
  },
  header: {
    minHeight: theme.control.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  title: { flex: 1 },
  body: { overflow: 'hidden' },
  measure: { position: 'absolute', left: 0, right: 0, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
}));

export function Accordion({ title, children, initiallyExpanded = false, durationMs = 250 }: AccordionProps) {
  const styles = useStyles();
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [contentHeight, setContentHeight] = useState(0);

  const bodyStyle = useAnimatedStyle(() => {
    const target = expanded ? contentHeight : 0;
    return { height: reducedMotion ? target : withTiming(target, { duration: durationMs }) };
  });
  const chevronStyle = useAnimatedStyle(() => {
    const target = expanded ? 180 : 0;
    return { transform: [{ rotate: `${reducedMotion ? target : withTiming(target, { duration: durationMs })}deg` }] };
  });

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={styles.header}
      >
        <ThemedText weight="semibold" style={styles.title}>
          {title}
        </ThemedText>
        <Animated.View style={chevronStyle}>
          <Icon name="chevronDown" size={20} color="textMuted" />
        </Animated.View>
      </Pressable>
      <Animated.View style={[styles.body, bodyStyle]} importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}>
        <View style={styles.measure} onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)}>
          {children}
        </View>
      </Animated.View>
    </View>
  );
}

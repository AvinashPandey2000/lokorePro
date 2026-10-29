import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { InputAccessoryView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { makeStyles, useTheme } from '@/theme';

// Animated one-time-code field. One hidden TextInput drives the visible cells,
// so typing, deletion, paste and SMS autofill stay in sync. Each cell pops a
// brand gradient fill when it receives a digit; the row shakes on `error`. The
// iOS number pad has no return key, so submit lives in a keyboard-accessory bar.

export type OtpStatus = 'default' | 'success' | 'error';

export interface OtpInputRef {
  focus: () => void;
  shake: () => void;
}

export interface OtpInputProps {
  value: string;
  onChangeText: (value: string) => void;
  length?: number;
  status?: OtpStatus;
  cellSize?: number;
  accessibilityLabel: string;
  onSubmit?: () => void;
  submitLabel?: string;
  /** Disable when the screen already shows its own submit button. */
  showSubmitAccessory?: boolean;
}

const ANIMATION_MS = 320;
const FOCUS_MS = 180;
const GRADIENT_START = { x: 0.5, y: 1 };
const GRADIENT_END = { x: 0.5, y: 0 };
const POP_IN = Easing.bezier(0.16, 1, 0.3, 1);

export const sanitizeOtp = (value: string, length: number): string => value.replace(/[^0-9]/g, '').slice(0, length);

/** A damped left-right wobble on the row. */
const runShake = (offset: SharedValue<number>): void => {
  const step = (toValue: number, duration: number) => withTiming(toValue, { duration, easing: Easing.inOut(Easing.quad) });
  offset.set(0);
  offset.set(
    withSequence(step(-10, 52), step(10, 78), step(-7.2, 72), step(4.8, 66), step(-2.5, 58), withSpring(0, { damping: 18, stiffness: 400 })),
  );
};

const useStyles = makeStyles((theme) => ({
  pressable: { width: '100%' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
    marginVertical: theme.spacing.sm,
    width: '100%',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.sm,
  },
  digit: { fontFamily: theme.typography.title.fontFamily, color: theme.colors.onBrand, textAlign: 'center' },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  accessoryBar: {
    alignItems: 'flex-end',
    backgroundColor: theme.colors.background,
    borderTopColor: theme.colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  accessoryButton: { minHeight: theme.control.iconButton, justifyContent: 'center', paddingHorizontal: theme.spacing.md },
  accessoryLabel: { fontFamily: theme.typography.title.fontFamily, fontSize: theme.typography.bodyLg.fontSize, color: theme.colors.primary },
  accessoryDisabled: { color: theme.colors.textSubtle },
}));

function OtpCell({ digit, active, status, size }: { digit: string; active: boolean; status: OtpStatus; size: number }) {
  const theme = useTheme();
  const styles = useStyles();
  const fill = useSharedValue(digit ? 1 : 0);
  const pop = useSharedValue(digit ? 1 : 0);
  const focus = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const filled = digit ? 1 : 0;
    fill.set(withTiming(filled, { duration: digit ? ANIMATION_MS : Math.round(ANIMATION_MS * 0.55), easing: digit ? POP_IN : Easing.inOut(Easing.quad) }));
    pop.set(withTiming(filled, { duration: digit ? Math.round(ANIMATION_MS * 0.88) : Math.round(ANIMATION_MS * 0.38), easing: digit ? POP_IN : Easing.in(Easing.quad) }));
  }, [digit, fill, pop]);

  useEffect(() => {
    focus.set(withTiming(active ? 1 : 0, { duration: FOCUS_MS, easing: Easing.out(Easing.cubic) }));
  }, [active, focus]);

  const cellStyle = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(focus.get(), [0, 1], [1, 1.035]) }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get(), transform: [{ scale: fill.get() }] }));
  const digitStyle = useAnimatedStyle(() => ({
    opacity: pop.get(),
    transform: [
      { translateY: interpolate(pop.get(), [0, 0.72, 1], [size * 0.13, -1, 0]) },
      { scale: interpolate(pop.get(), [0, 0.75, 1], [0.55, 1.04, 1]) },
    ],
  }));

  const gradient: [string, string] =
    status === 'success' ? [theme.colors.success, theme.colors.success] : [theme.colors.brandDeep, theme.colors.primary];
  const idleBorder = status === 'error' ? theme.colors.danger : theme.colors.border;

  return (
    <Animated.View
      style={[
        styles.cell,
        { width: size, height: size, borderColor: active ? theme.colors.primary : idleBorder, borderWidth: active ? 2 : theme.control.borderWidth },
        cellStyle,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
        <LinearGradient colors={gradient} start={GRADIENT_START} end={GRADIENT_END} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={digitStyle}>
        <Text allowFontScaling={false} style={[styles.digit, { fontSize: size * 0.43 }]}>
          {digit}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

export const OtpInput = forwardRef<OtpInputRef, OtpInputProps>(function OtpInput(
  {
    value,
    onChangeText,
    length = 6,
    status = 'default',
    cellSize = 48,
    accessibilityLabel,
    onSubmit,
    submitLabel = 'Continue',
    showSubmitAccessory = true,
  },
  ref,
) {
  const theme = useTheme();
  const styles = useStyles();
  const accessoryId = useId();
  const inputRef = useRef<TextInput>(null);
  const shakeX = useSharedValue(0);
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);

  const size = width > 0 ? Math.min(cellSize, Math.max(1, (width - theme.spacing.xs * (length - 1)) / length)) : cellSize;
  const code = sanitizeOtp(value, length);
  const complete = code.length === length;

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus(), shake: () => runShake(shakeX) }));

  useEffect(() => {
    // Shake only on the transition into `error`.
    if (status === 'error') runShake(shakeX);
  }, [status, shakeX]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.get() }] }));

  const submit = () => {
    if (!onSubmit || !complete) return;
    inputRef.current?.blur();
    onSubmit();
  };
  const showAccessory = showSubmitAccessory && Platform.OS === 'ios' && !!onSubmit;
  const activeIndex = Math.min(code.length, length - 1);

  return (
    <Pressable
      style={styles.pressable}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onPress={() => inputRef.current?.focus()}
      accessible={false}
    >
      <Animated.View style={[styles.row, rowStyle]} importantForAccessibility="no-hide-descendants">
        {Array.from({ length }, (_, index) => (
          <OtpCell key={index} digit={code[index] ?? ''} active={focused && index === activeIndex} status={status} size={size} />
        ))}
      </Animated.View>
      <TextInput
        ref={inputRef}
        style={styles.hiddenInput}
        value={code}
        onChangeText={(next) => onChangeText(sanitizeOtp(next, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={length}
        caretHidden
        returnKeyType="done"
        onSubmitEditing={submit}
        inputAccessoryViewID={showAccessory ? accessoryId : undefined}
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${code.length}/${length}` }}
        testID="otp-input"
      />
      {showAccessory ? (
        <InputAccessoryView nativeID={accessoryId}>
          <View style={styles.accessoryBar}>
            <Pressable
              onPress={submit}
              disabled={!complete}
              accessibilityRole="button"
              accessibilityState={{ disabled: !complete }}
              style={styles.accessoryButton}
            >
              <Text style={[styles.accessoryLabel, !complete && styles.accessoryDisabled]}>{submitLabel}</Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      ) : null}
    </Pressable>
  );
});

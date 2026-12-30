import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { SUPPORTED_LANGUAGES } from '@/core/i18n';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, motion, useTheme } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

const PILL_WIDTH = 48;

const useStyles = makeStyles(theme => ({
  segment: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    padding: theme.spacing.xs,
  },
  outlined: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    borderWidth: 1,
  },
  button: {
    width: PILL_WIDTH,
    minHeight: theme.control.iconButton - theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    top: theme.spacing.xs,
    bottom: theme.spacing.xs,
    left: theme.spacing.xs,
    width: PILL_WIDTH,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glassFill,
    ...theme.shadow.raised,
  },
  glass: { flex: 1, borderRadius: theme.radius.pill, overflow: 'hidden' },
}));

/** The glass moves behind fixed radio buttons so switching never moves a touch target. */
export function LanguageToggle({ outlined = false }: { outlined?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  const reducedMotion = useReducedMotion();
  const offset = SUPPORTED_LANGUAGES.indexOf(lang) * PILL_WIDTH;
  const position = useAnimatedStyle(() => ({
    transform: [{ translateX: reducedMotion ? offset : withSpring(offset, motion.spring.settle) }],
  }));

  return (
    <View style={[styles.segment, outlined && styles.outlined]} accessibilityRole="radiogroup" accessibilityLabel={t('mobile.language')}>
      <Animated.View pointerEvents="none" style={[styles.thumb, position]} testID="language-thumb">
        <GlassSurface testID="language-glass" style={styles.glass} tintColor={outlined ? colors.glassActive : undefined} />
      </Animated.View>
      {SUPPORTED_LANGUAGES.map(code => {
        const active = lang === code;
        return (
          <PressableScale
            key={code}
            scale="chip"
            onPress={() => {
              if (!active) void hapticSelection();
              setLang(code);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={LANGUAGE_META[code].nativeName}
            hitSlop={{ top: 4, bottom: 4 }}
            style={styles.button}
          >
            <ThemedText variant="bodyMedium" color={active ? 'primaryStrong' : 'textBody'}>
              {code.toUpperCase()}
            </ThemedText>
          </PressableScale>
        );
      })}
    </View>
  );
}

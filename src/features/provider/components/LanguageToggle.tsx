import { View } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { SUPPORTED_LANGUAGES } from '@/core/i18n';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

/** Each pill is 48pt wide at least, like the design's FR / EN pills. */
const PILL_MIN_WIDTH = 48;

const useStyles = makeStyles((theme) => ({
  segment: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.pill,
    padding: theme.spacing.xs,
  },
  // 36pt pill + 4pt track inset on each side keeps the whole control at 44pt.
  button: {
    minWidth: PILL_MIN_WIDTH,
    minHeight: theme.control.iconButton - theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  active: { backgroundColor: theme.colors.card, ...theme.shadow.raised },
}));

/** FR / EN pill switch used by the drawer footer and the More tab, named in full for screen readers. */
export function LanguageToggle() {
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  return (
    <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel={t('mobile.language')}>
      {SUPPORTED_LANGUAGES.map((code) => {
        const active = lang === code;
        const meta = LANGUAGE_META[code];
        return (
          <PressableScale
            key={code}
            scale="chip"
            onPress={() => setLang(code)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={meta.nativeName}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[styles.button, active && styles.active]}
          >
            <ThemedText variant="label" weight="bold" color={active ? 'primary' : 'textBody'}>
              {code.toUpperCase()}
            </ThemedText>
          </PressableScale>
        );
      })}
    </View>
  );
}

import { View } from 'react-native';

import { Flag } from '@/components/Flag';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { SUPPORTED_LANGUAGES } from '@/core/i18n';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { iconSize, makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  segment: { flexDirection: 'row', backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radius.md, padding: theme.spacing.xs, gap: theme.spacing.xs },
  button: {
    minWidth: theme.control.iconButton,
    minHeight: theme.control.iconButton - theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
  },
  active: { backgroundColor: theme.colors.card, ...theme.shadow.raised },
}));

/** FR / EN switch used by the drawer and the More tab: flag + code, named in full for screen readers. */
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
            style={[styles.button, active && styles.active]}
          >
            <Flag emoji={meta.flag} size={iconSize.md} />
            <ThemedText variant="label" weight="bold" color={active ? 'primary' : 'textMuted'}>
              {code.toUpperCase()}
            </ThemedText>
          </PressableScale>
        );
      })}
    </View>
  );
}

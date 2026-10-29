import { router } from 'expo-router';
import { View } from 'react-native';

import { AnimatedIcon } from '@/components/AnimatedIcon';
import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Flag } from '@/components/Flag';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import type { SupportedLanguage } from '@/core/i18n';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { iconSize, makeStyles } from '@/theme';

// French first: it is the official language in Burkina Faso and the app's
// primary locale. Each language names itself, independently of the active one.
const LANGUAGE_OPTIONS: readonly SupportedLanguage[] = ['fr', 'en'];

const useStyles = makeStyles((theme) => ({
  options: { gap: theme.spacing.md, marginVertical: theme.spacing.lg },
  option: {
    minHeight: theme.control.inputHeight + theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  selected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
  optionLabel: { flex: 1, minWidth: 0 },
  unchecked: { opacity: 0 },
  hint: { marginTop: theme.spacing.md },
  // Pins the CTA to the bottom of the full-height phone card (thumb zone);
  // on tablets the card hugs its content, so this has no effect.
  actions: { marginTop: 'auto' },
}));

export default function ChooseLanguageScreen() {
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  return (
    <AuthScreen title={`${t('intro.chooseTitle')} ${t('intro.chooseTitleAccent')}`} subtitle={t('intro.chooseBody')}>
      <View style={styles.options} accessibilityRole="radiogroup">
        {LANGUAGE_OPTIONS.map((key) => {
          const selected = lang === key;
          const meta = LANGUAGE_META[key];
          return (
            <PressableScale
              key={key}
              scale="card"
              onPress={() => setLang(key)}
              accessibilityRole="radio"
              accessibilityLabel={meta.nativeName}
              accessibilityState={{ checked: selected }}
              style={[styles.option, selected && styles.selected]}
            >
              <Flag emoji={meta.flag} size={iconSize.xl} />
              <ThemedText variant="bodyLg" weight={selected ? 'semibold' : 'medium'} style={styles.optionLabel}>
                {meta.nativeName}
              </ThemedText>
              <AnimatedIcon
                animation="pop"
                trigger={selected}
                name="checkCircle"
                filled
                size={iconSize.lg}
                color="primary"
                containerStyle={!selected && styles.unchecked}
              />
            </PressableScale>
          );
        })}
      </View>
      <View style={styles.actions}>
        <Button title={t('intro.continue').trim()} onPress={() => router.push('/onboarding')} />
        <ThemedText variant="caption" color="textMuted" align="center" style={styles.hint}>
          {t('intro.changeLater')}
        </ThemedText>
      </View>
    </AuthScreen>
  );
}

import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import type { SupportedLanguage } from '@/core/i18n';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

// Each language names itself, independently of the active locale.
const LANGUAGE_OPTIONS: { key: SupportedLanguage; label: string }[] = [
  { key: 'en', label: 'English' },
  { key: 'fr', label: 'Français' },
];

const useStyles = makeStyles((theme) => ({
  options: { gap: theme.spacing.md, marginVertical: theme.spacing.lg },
  option: {
    minHeight: theme.control.inputHeight + 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  selected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
  hint: { marginTop: theme.spacing.md },
}));

export default function ChooseLanguageScreen() {
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  return (
    <AuthScreen title={t('intro.chooseTitle')} subtitle={t('intro.chooseBody')}>
      <ThemedText variant="title">{t('intro.chooseTitleAccent')}</ThemedText>
      <View style={styles.options} accessibilityRole="radiogroup">
        {LANGUAGE_OPTIONS.map(({ key, label }) => (
          <Pressable
            key={key}
            onPress={() => setLang(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: lang === key }}
            style={[styles.option, lang === key && styles.selected]}
          >
            <ThemedText variant="bodyLg">{label}</ThemedText>
            {lang === key ? <Icon name="checkCircle" filled size={24} color="primary" /> : null}
          </Pressable>
        ))}
      </View>
      <Button title={t('intro.continue').trim()} onPress={() => router.push('/onboarding')} />
      <ThemedText variant="caption" color="textMuted" align="center" style={styles.hint}>
        {t('intro.changeLater')}
      </ThemedText>
    </AuthScreen>
  );
}

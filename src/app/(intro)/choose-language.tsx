import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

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
const LANGUAGE_ART = require('@assets/images/intro/language.png');
const LANGUAGE_OPTIONS: readonly SupportedLanguage[] = ['fr', 'en'];

const useStyles = makeStyles((theme) => ({
  content: { flexGrow: 1, justifyContent: 'center', gap: theme.spacing.xl, paddingBottom: theme.spacing.xxl },
  artwork: { width: '100%', height: 208 },
  compactArtwork: { height: 128 },
  heading: { gap: theme.spacing.sm },
  options: { gap: theme.spacing.md },
  option: {
    minHeight: theme.control.inputHeight + theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  selected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
  optionLabel: { flex: 1, minWidth: 0 },
  continueButton: { backgroundColor: theme.colors.primaryStrong, borderColor: theme.colors.primaryStrong },
  hint: { marginTop: theme.spacing.md },
}));

export default function ChooseLanguageScreen() {
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  const { height, fontScale } = useWindowDimensions();
  const compact = height < 800 || fontScale > 1.15;

  return (
    <AuthScreen intro onBack={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}>
      <View style={styles.content}>
        {height >= 680 && fontScale < 1.5 ? (
          <Image
            source={LANGUAGE_ART}
            style={[styles.artwork, compact && styles.compactArtwork]}
            contentFit="contain"
            accessible={false}
          />
        ) : null}
        <View style={styles.heading}>
          <ThemedText variant="h1" align="center">{t('intro.chooseTitle')}</ThemedText>
          <ThemedText color="textMuted" align="center">{t('intro.chooseBody')}</ThemedText>
        </View>
        <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={t('intro.chooseTitle')}>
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
                <ThemedText variant="bodyLg" weight="semibold" style={styles.optionLabel}>
                  {meta.nativeName}
                </ThemedText>
                <AnimatedIcon
                  animation="pop"
                  trigger={selected}
                  name={selected ? 'checkCircle' : 'circle'}
                  filled={selected}
                  size={iconSize.lg}
                  color={selected ? 'primary' : 'textSubtle'}
                />
              </PressableScale>
            );
          })}
        </View>
      </View>
      <View>
        <Button
          title={t('common.continue')}
          iconRight="arrowRight"
          style={styles.continueButton}
          onPress={() => router.push('/onboarding')}
        />
        <ThemedText variant="caption" color="textMuted" align="center" style={styles.hint}>
          {t('intro.changeLater')}
        </ThemedText>
      </View>
    </AuthScreen>
  );
}

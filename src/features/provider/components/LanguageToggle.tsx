import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { SUPPORTED_LANGUAGES } from '@/core/i18n';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  segment: { flexDirection: 'row', backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radius.sm, padding: 3, gap: 3 },
  button: {
    minWidth: theme.control.iconButton,
    minHeight: theme.control.iconButton - 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    borderRadius: 6,
  },
  active: { backgroundColor: theme.colors.card },
}));

/** FR / EN switch used by the drawer and the More tab. */
export function LanguageToggle() {
  const styles = useStyles();
  const { t, lang, setLang } = useLocale();
  return (
    <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel={t('mobile.language')}>
      {SUPPORTED_LANGUAGES.map((code) => (
        <Pressable
          key={code}
          onPress={() => setLang(code)}
          accessibilityRole="radio"
          accessibilityState={{ checked: lang === code }}
          accessibilityLabel={code === 'fr' ? 'Français' : 'English'}
          style={[styles.button, lang === code && styles.active]}
        >
          <ThemedText variant="caption" weight="bold" color={lang === code ? 'primary' : 'textMuted'}>
            {code.toUpperCase()}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

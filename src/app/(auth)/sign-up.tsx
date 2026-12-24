import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
    marginBottom: theme.spacing.xl,
  },
  tile: {
    width: theme.control.iconButton,
    height: theme.control.iconButton,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
}));

/** Sign-up step 1. The app is provider-only, so this leads straight into the account form. */
export default function SignUpScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <AuthScreen title={t('auth.signupTitle')} subtitle={t('auth.signupSubtitleProvider')} onBack={() => router.back()} step={t('auth.step1of3')}>
      {/* The app is provider-only: the single account type is shown pre-selected. */}
      <View style={styles.choice} accessible accessibilityRole="radio" accessibilityState={{ checked: true }}>
        <View style={styles.tile}>
          <Icon name="stethoscope" size={26} color="primary" />
        </View>
        <View style={styles.body}>
          <ThemedText variant="title">{t('auth.roleJoinProvider')}</ThemedText>
          <ThemedText variant="label" weight="regular" color="textMuted">
            {t('auth.roleJoinProviderDesc')}
          </ThemedText>
        </View>
        <Icon name="radioOn" size={22} color="primary" />
      </View>
      <Button title={t('auth.continueCta')} onPress={() => router.push('/sign-up-account')} />
      <AuthFooterLink prompt={t('auth.haveAccount')} label={t('auth.signInLink')} onPress={() => router.dismissTo('/login')} />
    </AuthScreen>
  );
}

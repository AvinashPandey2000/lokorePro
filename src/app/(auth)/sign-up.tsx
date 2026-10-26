import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
    marginBottom: theme.spacing.xl,
  },
  body: { flex: 1, gap: theme.spacing.xs },
}));

/** Sign-up step 1. The app is provider-only, so this leads straight into the account form. */
export default function SignUpScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <AuthScreen title={t('auth.signupTitle')} subtitle={t('auth.signupSubtitleProvider')} onBack={() => router.back()} step={t('auth.step1of3')}>
      <View style={styles.choice}>
        <IconTile icon="stethoscope" size={48} />
        <View style={styles.body}>
          <ThemedText variant="title">{t('auth.roleJoinProvider')}</ThemedText>
          <ThemedText color="textMuted">{t('auth.roleJoinProviderDesc')}</ThemedText>
        </View>
      </View>
      <Button title={t('auth.continueCta')} onPress={() => router.push('/sign-up-account')} />
      <AuthFooterLink prompt={t('auth.haveAccount')} label={t('auth.signInLink')} onPress={() => router.dismissTo('/login')} />
    </AuthScreen>
  );
}

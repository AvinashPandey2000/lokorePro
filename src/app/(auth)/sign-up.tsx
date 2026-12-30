import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { env } from '@/core/config/env';
import { useLocale } from '@/core/i18n/useLocale';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { RegistrationScreen } from '@/features/auth/components/RegistrationScreen';
import { useAuthStyles } from '@/features/auth/useAuthStyles';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles, useTheme } from '@/theme';

const REGISTRATION = require('@assets/images/intro/registration.png');

const useStyles = makeStyles(theme => ({
  content: { flexGrow: 1, justifyContent: 'center', gap: theme.spacing.xl, paddingBottom: theme.spacing.xxl },
  artwork: { height: 208, alignItems: 'center' },
  compact: { height: 128 },
  image: { width: '100%', height: '100%' },
  fade: { position: 'absolute', bottom: -theme.spacing.xs, width: '100%', height: '16%' },
  copy: { gap: theme.spacing.sm },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primarySoft,
  },
  details: { flex: 1, gap: theme.spacing.xs },
}));

export default function SignUpScreen() {
  const styles = useStyles();
  const auth = useAuthStyles();
  const { colors, iconSize } = useTheme();
  const backdrop = useIsTablet() ? colors.card : colors.background;
  const { height, fontScale } = useWindowDimensions();
  const { t } = useLocale();
  const live = env.authMode === 'live';

  return (
    <RegistrationScreen step={1}>
      <View style={styles.content}>
        {height >= 680 && fontScale < 1.5 ? (
          <View style={[styles.artwork, (height < 800 || fontScale > 1.15) && styles.compact]}>
            <Image source={REGISTRATION} style={styles.image} contentFit="contain" accessible={false} />
            <LinearGradient colors={[`${backdrop}00`, backdrop]} locations={[0, 0.85]} style={styles.fade} />
          </View>
        ) : null}
        <View style={styles.copy}>
          <ThemedText variant="h1" align="center">{t('auth.signupTitle')}</ThemedText>
          <ThemedText color="textMuted" align="center">{t('auth.signupSubtitleProvider')}</ThemedText>
        </View>
        <View style={styles.info}>
          <Icon name={live ? 'shieldAccount' : 'idCard'} size={iconSize.xl} color="primaryStrong" />
          <View style={styles.details}>
            <ThemedText weight="semibold">{t(live ? 'auth.approvalTitle' : 'auth.registrationTitle')}</ThemedText>
            <ThemedText variant="label" weight="regular" color="textBody">
              {t(live ? 'auth.approvalBody' : 'auth.registrationBody')}
            </ThemedText>
          </View>
        </View>
      </View>
      <Button title={t('auth.continueCta')} iconRight="arrowRight" style={auth.submit} onPress={() => router.push('/sign-up-complete-profile')} />
      <AuthFooterLink prompt={t('auth.haveAccount')} label={t('auth.signInLink')} onPress={() => router.dismissTo('/login')} />
    </RegistrationScreen>
  );
}

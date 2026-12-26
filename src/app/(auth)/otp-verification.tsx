import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { OtpInput } from '@/components/OtpInput';
import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { errorMessage } from '@/core/api/errorMessage';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { useVerifyOtp } from '@/features/auth/hooks';
import { isOtpIntent } from '@/features/auth/model';
import { formatCountdown, useResendCountdown } from '@/features/auth/useResendCountdown';
import { validateOtp } from '@/utils/validators';
import { makeStyles } from '@/theme';

const OTP_LENGTH = 6;

const useStyles = makeStyles((theme) => ({
  // Grows on the full-height phone card so the CTA sits in the thumb zone.
  form: { flexGrow: 1, gap: theme.spacing.md },
  resend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, minHeight: theme.control.iconButton },
  action: { marginTop: 'auto', paddingTop: theme.spacing.md },
}));

export default function OtpVerificationScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const params = useLocalSearchParams<{ intent?: string }>();
  // Route params are untrusted input; anything unknown falls back to login.
  const intent = isOtpIntent(params.intent) ? params.intent : 'login';
  const { setPendingSession } = useAuthFlow();
  const verify = useVerifyOtp();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const countdown = useResendCountdown();

  const resend = () => {
    countdown.restart();
    showToast({ tone: 'info', title: t('auth.otpResent') });
  };

  const submit = () => {
    if (verify.isPending) return;
    const error = validateOtp(code, OTP_LENGTH);
    if (error) {
      setCodeError(t(error.key, error.params));
      return;
    }
    setCodeError(null);
    verify.mutate(code, {
      onSuccess: (session) => {
        if (intent === 'forgot') {
          router.push('/reset-password');
          return;
        }
        setPendingSession(session);
        router.replace(intent === 'signup' ? '/success-sign-up' : '/role-detect');
      },
      onError: () => setCode(''),
    });
  };

  const status = codeError || verify.isError ? 'error' : 'default';

  return (
    <AuthScreen title={t('auth.otpHeading')} subtitle={t('auth.otpSubtitle')} onBack={() => router.back()}>
      <View style={styles.form}>
        <ThemedText variant="label">{t('auth.otpEnterCode')}</ThemedText>
        <OtpInput
          value={code}
          length={OTP_LENGTH}
          onChangeText={(value) => {
            setCode(value);
            setCodeError(null);
            verify.reset();
          }}
          status={status}
          onSubmit={submit}
          showSubmitAccessory={false}
          submitLabel={t('auth.otpVerifyContinue')}
          accessibilityLabel={t('auth.otpEnterCode')}
        />
        {codeError ? (
          <ThemedText variant="caption" color="danger" weight="medium" accessibilityRole="alert">
            {codeError}
          </ThemedText>
        ) : null}
        <Banner message={verify.isError ? errorMessage(verify.error, t) : null} />
        <View style={styles.resend}>
          <ThemedText color="textMuted">{t('auth.otpNotReceived')}</ThemedText>
          {countdown.canResend ? (
            <TextLink label={t('auth.otpResend')} onPress={resend} />
          ) : (
            <ThemedText
              weight="semibold"
              accessibilityLabel={t('auth.otpResendIn', { time: formatCountdown(countdown.remaining) })}
            >
              {formatCountdown(countdown.remaining)}
            </ThemedText>
          )}
        </View>
        <View style={styles.action}>
          <Button title={t('auth.otpVerifyContinue')} onPress={submit} loading={verify.isPending} />
        </View>
      </View>
    </AuthScreen>
  );
}

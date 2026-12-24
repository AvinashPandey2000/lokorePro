import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { errorMessage } from '@/core/api/errorMessage';
import { useLocale } from '@/core/i18n/useLocale';
import { useRequestPasswordReset } from '@/features/auth/hooks';
import { normalizeEmail, validateEmail, validatePhoneNumber } from '@/utils/validators';
import { phoneDigits } from '@/utils/phone';
import { makeStyles } from '@/theme';

type Channel = 'email' | 'mobile';

const useStyles = makeStyles((theme) => ({
  form: { gap: theme.spacing.lg },
  hint: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.infoBorder,
    backgroundColor: theme.colors.infoSurface,
  },
}));

export default function ForgotPasswordScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const request = useRequestPasswordReset();
  const [channel, setChannel] = useState<Channel>('email');
  const [contact, setContact] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (request.isPending) return;
    const invalid = channel === 'email' ? validateEmail(contact) : validatePhoneNumber(contact);
    if (invalid) {
      setError(t(invalid.key, invalid.params));
      return;
    }
    request.mutate(channel === 'email' ? { email: normalizeEmail(contact) } : { mobile: phoneDigits(contact) }, {
      onSuccess: () => router.push({ pathname: '/otp-verification', params: { intent: 'forgot' } }),
    });
  };

  const isEmail = channel === 'email';

  return (
    <AuthScreen title={t('auth.forgotHeading')} subtitle={t('auth.forgotSubtitle')} onBack={() => router.back()}>
      <View style={styles.form}>
        <ThemedText variant="label" color="textBody">
          {t('auth.forgotChooseMethod')}
        </ThemedText>
        <Segmented
          size="sm"
          accessibilityLabel={t('auth.forgotChooseMethod')}
          options={[
            { key: 'email', label: t('auth.methodEmailBtn') },
            { key: 'mobile', label: t('auth.methodMobileBtn') },
          ]}
          value={channel}
          onChange={(next) => {
            setChannel(next);
            setContact('');
            setError(null);
            request.reset();
          }}
        />
        <TextField
          label={isEmail ? t('auth.forgotEnterEmail') : t('auth.forgotEnterMobile')}
          placeholder={isEmail ? t('auth.emailPlaceholder') : t('auth.forgotEnterMobileShort')}
          value={contact}
          onChangeText={(value) => {
            setContact(value);
            setError(null);
          }}
          error={error}
          leftIcon={isEmail ? 'mail' : 'phone'}
          keyboardType={isEmail ? 'email-address' : 'phone-pad'}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isEmail ? 'email' : 'tel'}
          textContentType={isEmail ? 'emailAddress' : 'telephoneNumber'}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <Banner message={request.isError ? errorMessage(request.error, t) : null} />
        <Button title={t('auth.forgotSendOtp')} onPress={submit} loading={request.isPending} />
        <View style={styles.hint}>
          <ThemedText color="primaryStrong">{t('auth.forgotOtpHint')}</ThemedText>
        </View>
      </View>
    </AuthScreen>
  );
}

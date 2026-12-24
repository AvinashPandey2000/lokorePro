import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { PhoneField } from '@/features/auth/components/PhoneField';
import { DEFAULT_DIAL_CODE, toInternationalPhone, validatePhoneForCountry } from '@/utils/phone';
import { normalizeEmail, validateConfirmPassword, validateEmail, validatePassword } from '@/utils/validators';
import type { ValidationError } from '@/utils/validators';
import { makeStyles } from '@/theme';

interface AccountForm {
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

type AccountErrors = Partial<Record<keyof AccountForm, ValidationError | null>>;

const useStyles = makeStyles((theme) => ({
  // AuthScreen's heading has no eyebrow slot, so this step composes its own
  // heading with the same spacing (title gap 8, 24 below).
  heading: { marginBottom: theme.spacing.xl },
  eyebrow: { letterSpacing: 1.2, marginBottom: 6 },
  headingText: { gap: theme.spacing.sm },
  form: { gap: theme.spacing.lg },
  action: { marginTop: theme.spacing.sm },
}));

/** Sign-up step 2 — account credentials. */
export default function SignUpAccountScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const { updateDraft } = useAuthFlow();
  const [form, setForm] = useState<AccountForm>({ email: '', phone: '', password: '', confirmPassword: '' });
  const [dial, setDial] = useState(DEFAULT_DIAL_CODE);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [errors, setErrors] = useState<AccountErrors>({});

  const message = (error: ValidationError | null | undefined) => (error ? t(error.key, error.params) : null);
  const set = (key: keyof AccountForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: null }));
  };

  const submit = () => {
    const next: AccountErrors = {
      email: validateEmail(form.email),
      phone: validatePhoneForCountry(form.phone, dial),
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    };
    setErrors(next);
    if (next.email || next.phone || next.password || next.confirmPassword) return;
    if (!acceptTerms) {
      setTermsError(true);
      return;
    }
    updateDraft({ email: normalizeEmail(form.email), phone: toInternationalPhone(dial, form.phone), password: form.password });
    router.push('/sign-up-complete-profile');
  };

  return (
    <AuthScreen onBack={() => router.back()} step={t('auth.step2of3')}>
      <View style={styles.heading}>
        <ThemedText variant="caption" weight="bold" color="primary" style={styles.eyebrow}>
          {t('auth.providerAccount')}
        </ThemedText>
        <View style={styles.headingText}>
          <ThemedText variant="h1" accessibilityRole="header">
            {t('auth.joinAsProvider')}
          </ThemedText>
          <ThemedText color="textMuted">{t('auth.accountSubtitle')}</ThemedText>
        </View>
      </View>
      <View style={styles.form}>
        <TextField
          label={t('auth.emailLabel')}
          placeholder={t('auth.emailPlaceholder')}
          value={form.email}
          onChangeText={(value) => set('email', value)}
          error={message(errors.email)}
          leftIcon="mail"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />
        <PhoneField
          dial={dial}
          onDialChange={(code) => {
            setDial(code);
            set('phone', '');
          }}
          value={form.phone}
          onChangeText={(value) => set('phone', value)}
          error={message(errors.phone)}
        />
        <TextField
          label={t('auth.password')}
          placeholder={t('auth.resetCreatePlaceholder')}
          value={form.password}
          onChangeText={(value) => set('password', value)}
          error={message(errors.password)}
          leftIcon="lock"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          label={t('auth.confirmPassword')}
          placeholder={t('auth.resetReenterPlaceholder')}
          value={form.confirmPassword}
          onChangeText={(value) => set('confirmPassword', value)}
          error={message(errors.confirmPassword)}
          leftIcon="lockCheck"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <Banner message={termsError ? t('auth.acceptTermsError') : null} />
        <Checkbox
          checked={acceptTerms}
          error={termsError}
          onChange={(value) => {
            setAcceptTerms(value);
            setTermsError(false);
          }}
          label={t('auth.acceptTermsLabel')}
        />
        <Button title={t('auth.continueCta')} iconRight="arrowRight" onPress={submit} style={styles.action} />
      </View>
      <AuthFooterLink prompt={t('auth.haveAccount')} label={t('auth.signInLink')} onPress={() => router.dismissTo('/login')} />
    </AuthScreen>
  );
}

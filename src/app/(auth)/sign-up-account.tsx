import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { TextField } from '@/components/TextField';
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
  form: { gap: theme.spacing.lg },
  terms: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
  },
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
    <AuthScreen title={t('auth.joinAsProvider')} subtitle={t('auth.accountSubtitle')} onBack={() => router.back()} step={t('auth.step2of3')}>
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
          placeholder="••••••••"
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
          placeholder="••••••••"
          value={form.confirmPassword}
          onChangeText={(value) => set('confirmPassword', value)}
          error={message(errors.confirmPassword)}
          leftIcon="lock"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <Banner message={termsError ? t('auth.acceptTermsError') : null} />
        <View style={styles.terms}>
          <Checkbox
            checked={acceptTerms}
            error={termsError}
            onChange={(value) => {
              setAcceptTerms(value);
              setTermsError(false);
            }}
            label={t('auth.acceptTermsLabel')}
          />
        </View>
        <Button title={t('auth.continueCta')} iconRight="arrowRight" onPress={submit} />
      </View>
      <AuthFooterLink prompt={t('auth.haveAccount')} label={t('auth.signInLink')} onPress={() => router.dismissTo('/login')} />
    </AuthScreen>
  );
}

import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { env } from '@/core/config/env';
import { RegistrationScreen } from '@/features/auth/components/RegistrationScreen';
import { Banner } from '@/components/Banner';
import { useAuthStyles } from '@/features/auth/useAuthStyles';
import { Button } from '@/components/Button';
import { RegistrationPolicies } from '@/features/auth/components/RegistrationPolicies';
import { SuccessPanel } from '@/features/auth/components/SuccessPanel';
import { useRegisterProvider } from '@/features/auth/hooks';
import { useIsOnline } from '@/hooks/useIsOnline';
import { TextField } from '@/components/TextField';
import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { registrationErrorKey, validProviderPassword } from '@/features/auth/registration';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { PhoneField } from '@/features/auth/components/PhoneField';
import { DEFAULT_DIAL_CODE, phoneDigits, toInternationalPhone, validatePhoneForCountry } from '@/utils/phone';
import { normalizeEmail, validateConfirmPassword, validateEmail } from '@/utils/validators';
import type { ValidationError } from '@/utils/validators';
import { makeStyles } from '@/theme';

interface AccountForm {
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

type AccountErrors = Partial<Record<keyof AccountForm, ValidationError | null>>;

const useStyles = makeStyles(theme => ({
  form: { gap: theme.spacing.md },
  password: { gap: theme.spacing.sm },
}));

/** Sign-up step 3 — account credentials. */
export default function SignUpAccountScreen() {
  const styles = useStyles();
  const auth = useAuthStyles();
  const { t } = useLocale();
  const { draft, resetDraft } = useAuthFlow();
  const register = useRegisterProvider();
  const online = useIsOnline();
  const live = env.authMode === 'live';
  const { firstName, lastName, countryId, providerTypeId } = draft;
  const [form, setForm] = useState<AccountForm>({ email: '', phone: '', password: '', confirmPassword: '' });
  const [dial, setDial] = useState(DEFAULT_DIAL_CODE);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [errors, setErrors] = useState<AccountErrors>({});

  if (live && register.isSuccess) {
    return (
      <RegistrationScreen>
        <SuccessPanel
          registration
          title={t('registration.submitted')}
          body={t(register.data === 'failed' ? 'registration.failedDelivery' : 'registration.' + register.data)}
          action={t('auth.signInLink')}
          onAction={() => router.dismissTo('/login')}
        />
      </RegistrationScreen>
    );
  }
  if (!firstName || !lastName || (live && (!countryId || !providerTypeId))) {
    return <Redirect href="/sign-up-complete-profile" />;
  }

  const errorKey = register.isError ? registrationErrorKey(register.error) : null;
  const message = (error: ValidationError | null | undefined) => (error ? t(error.key, error.params) : null);
  const set = (key: keyof AccountForm, value: string) => {
    if (register.isError) register.reset();
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: null }));
  };

  const submit = () => {
    if (register.isPending || !online) return;
    const next: AccountErrors = {
      email: validateEmail(form.email),
      phone: validatePhoneForCountry(form.phone, dial) ?? (phoneDigits(form.phone).length < 7
        ? { key: 'validation.phoneRange', params: { min: 7, max: 15 } } : null),
      password: validProviderPassword(form.password) ? null : { key: 'validation.providerPassword' },
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    };
    setErrors(next);
    if (next.email || next.phone || next.password || next.confirmPassword) return;
    if (!acceptTerms) {
      setTermsError(true);
      return;
    }
    const credentials = {
      countryCode: toInternationalPhone(dial, ''),
      email: normalizeEmail(form.email),
      phone: toInternationalPhone(dial, form.phone),
      password: form.password,
    };
    register.mutate({ ...draft, ...credentials, firstName, lastName }, {
      onSuccess: () => {
        if (live) {
          resetDraft();
          setForm({ email: '', phone: '', password: '', confirmPassword: '' });
        } else {
          setForm({ email: '', phone: '', password: '', confirmPassword: '' });
          router.push({ pathname: '/otp-verification', params: { intent: 'signup' } });
        }
      },
    });
  };

  return (
    <RegistrationScreen
      step={3}
      busy={register.isPending}
      title={t('auth.accountDetails')}
      subtitle={live ? undefined : t('auth.accountSubtitle')}
    >
      <View style={styles.form} pointerEvents={register.isPending ? 'none' : 'auto'}>
        <TextField
          variant="prominent"
          maxLength={255}
          label={t('auth.emailLabel')}
          placeholder={t('auth.verificationEmailPlaceholder')}
          value={form.email}
          onChangeText={value => set('email', value)}
          error={message(errors.email)}
          leftIcon="mail"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />
        <PhoneField
          variant="prominent"
          dial={dial}
          onDialChange={code => {
            setDial(code);
            set('phone', '');
          }}
          value={form.phone}
          onChangeText={value => set('phone', value)}
          error={message(errors.phone)}
        />
        <View style={styles.password}>
          <TextField
            variant="prominent"
            label={t('auth.password')}
            helper={form.password ? undefined : t('validation.providerPassword')}
            placeholder={t('auth.resetCreatePlaceholder')}
            value={form.password}
            onChangeText={value => set('password', value)}
            error={message(errors.password)}
            leftIcon="lock"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
          />
          {form.password ? (
            <PasswordStrength password={form.password} provider />
          ) : null}
        </View>
        <TextField
          variant="prominent"
          label={t('auth.confirmPassword')}
          placeholder={t('auth.resetReenterPlaceholder')}
          value={form.confirmPassword}
          onChangeText={value => set('confirmPassword', value)}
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
        <RegistrationPolicies
          accepted={acceptTerms}
          error={termsError}
          onChange={value => {
            setAcceptTerms(value);
            setTermsError(false);
          }}
        />
        <Banner message={!online ? t('errors.offlineBanner') : errorKey ? t(errorKey) : null} />
        <Button
          title={t(live ? 'registration.submit' : 'auth.completeSignup')}
          iconRight="arrowRight"
          onPress={submit}
          loading={register.isPending}
          disabled={!online}
          style={auth.submit}
        />
      </View>
      {!register.isPending ? <AuthFooterLink
        prompt={t('auth.haveAccount')}
        label={t('auth.signInLink')}
        onPress={() => router.dismissTo('/login')}
      /> : null}
    </RegistrationScreen>
  );
}

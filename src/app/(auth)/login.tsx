import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { env } from '@/core/config/env';
import { ProviderLogin } from '@/features/auth/components/ProviderLogin';
import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { errorMessage } from '@/core/api/errorMessage';
import { useLocale } from '@/core/i18n/useLocale';
import { selectLastSignOutReason, useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { signOutReasonAcknowledged } from '@/core/store/sessionSlice';
import { AuthFooterLink } from '@/features/auth/components/AuthFooterLink';
import { PhoneField } from '@/features/auth/components/PhoneField';
import { useLogin } from '@/features/auth/hooks';
import type { LoginMethod } from '@/features/auth/model';
import { DEFAULT_DIAL_CODE, toInternationalPhone, validatePhoneForCountry } from '@/utils/phone';
import { normalizeEmail, validateEmail, validatePassword } from '@/utils/validators';
import type { ValidationError } from '@/utils/validators';
import { makeStyles } from '@/theme';

type LoginErrors = Partial<Record<'email' | 'phone' | 'password', ValidationError | null>>;

const useStyles = makeStyles((theme) => ({
  form: { gap: theme.spacing.lg },
  passwordHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secure: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  divider: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  line: { flex: 1, height: 1, backgroundColor: theme.colors.border },
}));

export default function LoginScreen() {
  return env.authMode === 'live' ? <ProviderLogin /> : <MockLoginScreen />;
}

function MockLoginScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const dispatch = useAppDispatch();
  const signOutReason = useAppSelector(selectLastSignOutReason);
  const login = useLogin();
  const [method, setMethod] = useState<LoginMethod>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dial, setDial] = useState(DEFAULT_DIAL_CODE);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});

  const message = (error: ValidationError | null | undefined) => (error ? t(error.key, error.params) : null);
  const clear = (field: keyof LoginErrors) => {
    setErrors((current) => ({ ...current, [field]: null }));
    login.reset();
    if (signOutReason) dispatch(signOutReasonAcknowledged());
  };

  const submit = () => {
    if (login.isPending) return;
    const next: LoginErrors = {
      email: method === 'email' ? validateEmail(email) : null,
      phone: method === 'phone' ? validatePhoneForCountry(phone, dial) : null,
      password: validatePassword(password),
    };
    setErrors(next);
    if (next.email || next.phone || next.password) return;
    const identifier = method === 'email' ? normalizeEmail(email) : toInternationalPhone(dial, phone);
    login.mutate(
      { identifier, password, persist: remember },
      { onSuccess: () => router.push({ pathname: '/otp-verification', params: { intent: 'login' } }) },
    );
  };

  const sessionNotice =
    signOutReason === 'sessionExpired'
      ? t('errors.sessionExpiredBody')
      : signOutReason === 'idle'
        ? t('session.idleLogoutBody')
        : null;

  return (
    <AuthScreen title={t('auth.welcomeBack')} subtitle={t('auth.subtitleProvider')}>
      <View style={styles.form}>
        <Banner tone="info" title={signOutReason === 'idle' ? t('session.idleLogoutTitle') : t('errors.sessionExpiredTitle')} message={sessionNotice} />
        <ThemedText variant="label" color="textBody">
          {t('auth.signInWith')}
        </ThemedText>
        <Segmented
          size="sm"
          accessibilityLabel={t('auth.signInWith')}
          options={[
            { key: 'email', label: t('auth.methodEmail') },
            { key: 'phone', label: t('auth.methodPhone') },
          ]}
          value={method}
          onChange={(next) => {
            setMethod(next);
            setErrors({});
            login.reset();
          }}
        />
        {method === 'email' ? (
          <TextField
            label={t('auth.emailLabel')}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              clear('email');
            }}
            error={message(errors.email)}
            leftIcon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
        ) : (
          <PhoneField
            dial={dial}
            onDialChange={(code) => {
              setDial(code);
              setPhone('');
              clear('phone');
            }}
            value={phone}
            onChangeText={(value) => {
              setPhone(value);
              clear('phone');
            }}
            error={message(errors.phone)}
          />
        )}
        <View>
          <View style={styles.passwordHeader}>
            <ThemedText variant="label">{t('auth.password')}</ThemedText>
            <TextLink label={t('auth.forgot')} onPress={() => router.push('/forgot-password')} />
          </View>
          <TextField
            accessibilityLabel={t('auth.password')}
            placeholder="••••••••"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              clear('password');
            }}
            error={message(errors.password)}
            leftIcon="lock"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        </View>
        <Banner message={login.isError ? errorMessage(login.error, t) : null} />
        <Checkbox checked={remember} onChange={setRemember} label={t('auth.keepSignedIn')} />
        <Button title={t('auth.signIn')} onPress={submit} loading={login.isPending} />
        <View style={styles.secure}>
          <Icon name="shield" size={20} color="primary" />
          <ThemedText variant="caption" color="textMuted">
            {t('auth.twoFactorNote')}
          </ThemedText>
        </View>
        <View style={styles.divider}>
          <View style={styles.line} />
          <ThemedText variant="label" weight="regular" color="textSubtle">
            {t('auth.or')}
          </ThemedText>
          <View style={styles.line} />
        </View>
      </View>
      <AuthFooterLink prompt={t('auth.newToLoktore')} label={t('auth.createAccount')} onPress={() => router.push('/sign-up')} />
    </AuthScreen>
  );
}

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { TextInput } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { useAuthStyles } from '@/features/auth/useAuthStyles';
import { Button } from '@/components/Button';
import { OtpInput } from '@/components/OtpInput';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { isAppError } from '@/core/api/appError';
import { useLocale } from '@/core/i18n/useLocale';
import { selectLastSignOutReason, useAppSelector } from '@/core/store/hooks';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { useIsOnline } from '@/hooks/useIsOnline';
import { makeStyles } from '@/theme';
import { normalizeEmail, validateEmail } from '@/utils/validators';
import { hapticError } from '@/utils/haptics';

import { useProviderLogin, useSetupMfa } from '../hooks';
import { AuthFooterLink } from './AuthFooterLink';

const SIGN_IN_ART = require('@assets/images/intro/sign-in.png');

const useStyles = makeStyles(theme => ({
  form: { gap: theme.spacing.lg },
  credentials: { flexGrow: 1, justifyContent: 'center', paddingBottom: theme.spacing.xl },
  heading: { alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  halo: {
    height: 120,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primarySoft,
    marginBottom: theme.spacing.sm,
  },
  compactHalo: { height: 96 },
  artwork: { width: '90%', height: '90%' },
}));

export function ProviderLogin() {
  const styles = useStyles();
  const auth = useAuthStyles();
  const { height, fontScale } = useWindowDimensions();
  const passwordRef = useRef<TextInput>(null);
  const { t, pick } = useLocale();
  const reason = useAppSelector(selectLastSignOutReason);
  const online = useIsOnline();
  const login = useProviderLogin();
  const setup = useSetupMfa();
  const [{ email, password, code }, setForm] = useState({ email: '', password: '', code: '' });
  // Autofill, keyboard submit and taps can all arrive before the next render.
  const latest = useRef({ email: '', password: '', code: '' });
  const submitting = useRef(false);
  const edit = (patch: Partial<typeof latest.current>) => {
    latest.current = { ...latest.current, ...patch };
    setForm(latest.current);
  };
  const [step, setStep] = useState<'credentials' | 'setup' | 'verify'>('credentials');
  const [attempted, setAttempted] = useState(false);
  const busy = login.isPending || setup.isPending;
  const invalidEmail = validateEmail(email);
  const challenge = step !== 'credentials';
  const back = () => {
    if (busy) return;
    login.reset();
    setup.reset();
    setStep('credentials');
    edit({ code: '' });
  };
  const submit = (nativePassword?: string) => {
    if (submitting.current || busy || !online) return;
    if (nativePassword !== undefined && nativePassword !== latest.current.password) {
      edit({ password: nativePassword });
    }
    setAttempted(true);
    const values = latest.current;
    if (validateEmail(values.email) || !values.password || (challenge && values.code.length !== 6)) return;
    const credentials = { identifier: normalizeEmail(values.email), password: values.password, persist: true };
    submitting.current = true;
    login.mutate(
      { ...credentials, totpCode: challenge ? values.code : undefined, secret: setup.data },
      {
        onSettled: () => {
          submitting.current = false;
        },
        onError: error => {
          if (!isAppError(error)) {
            void hapticError();
            return;
          }
          if (error.code === 'MFA_SETUP_REQUIRED' && !challenge) {
            login.reset();
            setup.mutate(credentials, {
              onSuccess: () => setStep('setup'),
              onError: () => { void hapticError(); },
            });
          } else if (error.code === 'MFA_REQUIRED') {
            setup.reset();
            setStep('verify');
            edit({ code: '' });
            if (!challenge) login.reset();
            else void hapticError();
          } else {
            void hapticError();
          }
        },
      },
    );
  };
  const failure = login.error ?? setup.error;
  const fallbackMessage =
    isAppError(failure) && (failure.isConnectivity || failure.kind === 'server')
      ? t('errors.' + failure.kind)
      : !online
        ? t('errors.offlineBanner')
        : isAppError(failure) && failure.kind === 'rateLimited'
          ? t('errors.rateLimited')
          : failure
            ? challenge
              ? pick(['Vérifiez le code ou recommencez la connexion.', 'Check the code or restart sign-in.'])
              : pick([
                  'Vérifiez vos identifiants et l’approbation de votre compte professionnel.',
                  'Check your credentials and make sure your provider account is approved.',
                ])
            : null;
  const statusMessage = !challenge && isAppError(failure) ? (
    failure.code === 'EMAIL_VERIFICATION_REQUIRED' ? t('registration.verifyFirst')
      : failure.code === 'ACCOUNT_PENDING_APPROVAL' ? t('registration.pending') : null
  ) : null;
  const message = !challenge && isAppError(failure) && failure.code === 'INVALID_CREDENTIALS'
    ? pick([
        'E-mail ou mot de passe refusé. Vérifiez les espaces et les caractères spéciaux.',
        'Email or password rejected. Check for extra spaces and special characters.',
      ])
    : fallbackMessage;
  return (
    <AuthScreen
      headerAction={<LanguageToggle outlined />}
      title={challenge ? pick(['Vérification en deux étapes', 'Two-step verification']) : undefined}
      subtitle={challenge ? pick([
        'Entrez le code de votre application d’authentification.',
        'Enter the code from your authenticator app.',
      ]) : undefined}
      onBack={challenge ? back : undefined}
    >
      <View style={[styles.form, !challenge && styles.credentials]}>
        {challenge ? (
          <>
            {step === 'setup' ? (
              <>
                <Banner
                  tone="info"
                  message={pick([
                    'Ajoutez cette clé dans votre application d’authentification. Gardez-la privée.',
                    'Add this key to your authenticator app. Keep it private.',
                  ])}
                />
                <ThemedText selectable weight="semibold">
                  {setup.data}
                </ThemedText>
              </>
            ) : null}
            <OtpInput
              value={code}
              onChangeText={value => {
                if (submitting.current || busy) return;
                edit({ code: value });
                login.reset();
              }}
              accessibilityLabel={t('auth.otpEnterCode')}
              showSubmitAccessory={false}
            />
          </>
        ) : (
          <>
            <View style={styles.heading}>
              {height >= 680 && fontScale < 1.5 ? (
                <View style={[styles.halo, (height < 800 || fontScale > 1.15) && styles.compactHalo]}>
                  <Image
                    testID="sign-in-artwork"
                    source={SIGN_IN_ART}
                    contentFit="contain"
                    accessible={false}
                    style={styles.artwork}
                  />
                </View>
              ) : null}
              <ThemedText variant="h1" align="center">{t('auth.welcomeBack')}</ThemedText>
              <ThemedText color="textMuted" align="center">{t('auth.signInSubtitle')}</ThemedText>
            </View>
            {reason && reason !== 'user' && !attempted ? (
              <Banner
                tone="info"
                message={reason === 'idle' ? t('session.idleLogoutBody') : t('errors.sessionExpiredBody')}
              />
            ) : null}
            <TextField
              variant="prominent"
              label={t('auth.emailLabel')}
              placeholder={t('auth.signInEmailPlaceholder')}
              value={email}
              onChangeText={value => {
                if (submitting.current || busy) return;
                edit({ email: value });
                login.reset();
                setup.reset();
              }}
              disabled={busy}
              error={attempted && invalidEmail ? t(invalidEmail.key) : null}
              leftIcon="mail"
              keyboardType="email-address"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
              variant="prominent"
              ref={passwordRef}
              label={t('auth.password')}
              value={password}
              onChangeText={value => {
                if (submitting.current || busy) return;
                edit({ password: value });
                login.reset();
                setup.reset();
              }}
              disabled={busy}
              error={attempted && !password ? t('validation.passwordRequired') : null}
              leftIcon="lock"
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={event => submit(event?.nativeEvent?.text)}
            />
          </>
        )}
        <Banner tone={statusMessage ? 'info' : 'danger'} message={statusMessage || message} />
        <Button
          title={challenge ? t('auth.otpVerifyContinue') : t('auth.signIn')}
          iconRight="arrowRight"
          style={auth.submit}
          loading={busy}
          disabled={!online || (challenge && code.length !== 6)}
          onPress={() => submit()}
        />
      </View>
      {!challenge && !busy ? (
        <AuthFooterLink
          prompt={t('auth.newToLoktore')}
          label={t('auth.createAccount')}
          onPress={() => router.push('/sign-up')}
        />
      ) : null}
    </AuthScreen>
  );
}

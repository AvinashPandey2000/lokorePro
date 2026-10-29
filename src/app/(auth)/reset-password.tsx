import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { errorMessage } from '@/core/api/errorMessage';
import { useLocale } from '@/core/i18n/useLocale';
import { useResetPassword } from '@/features/auth/hooks';
import { validateConfirmPassword, validatePassword } from '@/utils/validators';
import type { ValidationError } from '@/utils/validators';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  form: { gap: theme.spacing.lg },
}));

export default function ResetPasswordScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const reset = useResetPassword();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: ValidationError | null; confirm?: ValidationError | null }>({});

  const message = (error: ValidationError | null | undefined) => (error ? t(error.key, error.params) : null);

  const submit = () => {
    if (reset.isPending) return;
    const next = { password: validatePassword(password), confirm: validateConfirmPassword(password, confirm) };
    setErrors(next);
    if (next.password || next.confirm) return;
    // replace: the recovery steps must not be reachable with Back afterwards.
    reset.mutate(password, { onSuccess: () => router.replace('/success-reset-password') });
  };

  return (
    <AuthScreen title={t('auth.resetHeading')} subtitle={t('auth.resetSubtitle')} onBack={() => router.back()}>
      <View style={styles.form}>
        <TextField
          label={t('auth.resetSetPassword')}
          placeholder={t('auth.resetCreatePlaceholder')}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: null }));
          }}
          error={message(errors.password)}
          leftIcon="lock"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          label={t('auth.resetConfirmPassword')}
          placeholder={t('auth.resetReenterPlaceholder')}
          value={confirm}
          onChangeText={(value) => {
            setConfirm(value);
            setErrors((current) => ({ ...current, confirm: null }));
          }}
          error={message(errors.confirm)}
          leftIcon="lock"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        <Banner message={reset.isError ? errorMessage(reset.error, t) : null} />
        <Button title={t('auth.resetCta')} onPress={submit} loading={reset.isPending} />
      </View>
    </AuthScreen>
  );
}

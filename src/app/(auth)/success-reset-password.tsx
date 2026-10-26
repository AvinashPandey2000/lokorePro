import { router } from 'expo-router';

import { AuthScreen } from '@/components/AuthScreen';
import { useLocale } from '@/core/i18n/useLocale';
import { SuccessPanel } from '@/features/auth/components/SuccessPanel';

export default function SuccessResetPasswordScreen() {
  const { t } = useLocale();
  return (
    <AuthScreen>
      <SuccessPanel
        title={t('auth.successCongrats')}
        body={t('auth.successResetBody').trim()}
        action={t('auth.successSignInNow').trim()}
        onAction={() => router.dismissTo('/login')}
      />
    </AuthScreen>
  );
}

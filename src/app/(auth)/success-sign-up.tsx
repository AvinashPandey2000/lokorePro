import { useState } from 'react';

import { RegistrationScreen } from '@/features/auth/components/RegistrationScreen';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { SuccessPanel } from '@/features/auth/components/SuccessPanel';
import { useSession } from '@/features/session/useSession';

export default function SuccessSignUpScreen() {
  const { t } = useLocale();
  const { pendingSession, resetDraft } = useAuthFlow();
  const { signIn } = useSession();
  const [entering, setEntering] = useState(false);

  const enter = async () => {
    if (entering) return;
    setEntering(true);
    resetDraft();
    showToast({ tone: 'success', title: t('auth.accountCreated') });
    await signIn(pendingSession ?? { token: null, userId: null });
  };

  return (
    <RegistrationScreen>
      <SuccessPanel
        registration
        title={t('auth.accountReady')}
        body={t('auth.profileCompleted')}
        action={t('auth.goToDashboard')}
        onAction={() => void enter()}
        loading={entering}
      />
    </RegistrationScreen>
  );
}

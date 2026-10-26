import { router } from 'expo-router';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { useLocale } from '@/core/i18n/useLocale';

export default function WelcomeScreen() {
  const { t } = useLocale();
  return (
    <AuthScreen title={`${t('intro.welcomeTo')}Loktoré`} subtitle={t('intro.welcomeBody')}>
      <Button title={t('intro.continue').trim()} onPress={() => router.push('/choose-language')} />
    </AuthScreen>
  );
}

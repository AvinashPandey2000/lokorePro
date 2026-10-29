import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

const useStyles = makeStyles(() => ({
  // Pins the CTA to the bottom of the full-height phone card (thumb zone);
  // on tablets the card hugs its content, so this has no effect.
  actions: { marginTop: 'auto' },
}));

export default function WelcomeScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <AuthScreen title={`${t('intro.welcomeTo')}Loktoré`} subtitle={t('intro.welcomeBody')}>
      <View style={styles.actions}>
        <Button title={t('intro.continue').trim()} onPress={() => router.push('/choose-language')} />
      </View>
    </AuthScreen>
  );
}

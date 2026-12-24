import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

const PRACTICE = require('@assets/images/intro/practice.png');

const useStyles = makeStyles((theme) => ({
  // Fills the space between the copy and the CTA on the full-height phone card,
  // which keeps the CTA in the thumb zone; on tablets the card hugs its content.
  illustration: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: theme.spacing.xl },
  image: { width: '100%', maxWidth: 340, aspectRatio: 3 / 2 },
}));

export default function WelcomeScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <AuthScreen title={`${t('intro.welcomeTo')}Loktoré`} subtitle={t('intro.welcomeBody')}>
      <View style={styles.illustration}>
        <Image testID="welcome-illustration" source={PRACTICE} style={styles.image} contentFit="contain" accessible={false} />
      </View>
      <Button title={t('intro.continue').trim()} onPress={() => router.push('/choose-language')} />
    </AuthScreen>
  );
}

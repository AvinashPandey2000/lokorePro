import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { AUTH_CONTENT_MAX } from '@/constants/layout';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';

const PRACTICE = require('@assets/images/intro/practice.png');

const useStyles = makeStyles((theme) => ({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  artwork: {
    width: '100%',
    maxWidth: AUTH_CONTENT_MAX,
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    width: '75%',
    aspectRatio: 1,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
  },
  image: { width: '100%', aspectRatio: 3 / 2 },
  fade: { position: 'absolute', bottom: -theme.spacing.xs, width: '100%', height: '16%' },
  copy: { gap: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
}));

export default function WelcomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useLocale();
  return (
    <AuthScreen intro>
      <View style={styles.content}>
        <View style={styles.artwork}>
          <LinearGradient colors={[colors.primarySoft, colors.card]} style={styles.backdrop} />
          <Image testID="welcome-illustration" source={PRACTICE} style={styles.image} contentFit="contain" accessible={false} />
          <LinearGradient colors={[`${colors.card}00`, colors.card]} locations={[0, 0.85]} style={styles.fade} />
        </View>
        <View style={styles.copy}>
          <ThemedText variant="h1" align="center">{t('mobile.welcome')}</ThemedText>
          <ThemedText color="textMuted" align="center">{t('intro.welcomeBody')}</ThemedText>
        </View>
      </View>
      <Button title={t('intro.getStarted')} iconRight="arrowRight" onPress={() => router.push('/choose-language')} />
    </AuthScreen>
  );
}

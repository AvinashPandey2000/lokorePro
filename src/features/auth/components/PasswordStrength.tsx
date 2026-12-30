import { View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Icon } from '@/components/Icon';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { providerPasswordRules } from '../registration';
import { PASSWORD_STRENGTH_STEPS, passwordStrength } from '../model';

const useStyles = makeStyles((theme) => ({
  checks: { gap: theme.spacing.xs },
  check: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
  label: { flex: 1 },
  row: { flexDirection: 'row', gap: theme.spacing.xs },
  segment: { flex: 1, height: 4, borderRadius: theme.radius.full },
}));

/** Weak → strong: danger, then accent, then the brand blue (no green in this market). */
const toneFor = (score: number): ColorRole => (score < 2 ? 'danger' : score < 3 ? 'accent' : 'primary');

/** Four-segment strength meter under a new-password field. */
export function PasswordStrength({ password, provider = false }: { password: string; provider?: boolean }) {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useLocale();
  const checks = providerPasswordRules(password);
  const score = provider ? Object.values(checks).filter(Boolean).length : passwordStrength(password);
  const tone = toneFor(score);
  const meter = (
    <View
      testID="password-strength"
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('auth.passwordStrength')}
      accessibilityValue={{ min: 0, max: PASSWORD_STRENGTH_STEPS, now: score }}
    >
      {Array.from({ length: PASSWORD_STRENGTH_STEPS }, (_, i) => (
        <View
          key={i}
          style={[styles.segment, { backgroundColor: theme.colors[i < score ? tone : 'surfaceMuted'] }]}
        />
      ))}
    </View>
  );
  if (!provider) return meter;
  return (
    <View style={styles.checks}>
      {meter}
      {Object.entries(checks).map(([key, met]) => (
        <View key={key} style={styles.check} accessible accessibilityLabel={t('registration.' + key) + ', ' + t(met ? 'registration.met' : 'registration.unmet')}>
          <Icon name={met ? 'checkCircle' : 'circle'} filled={met} color={met ? 'primary' : 'textMuted'} size={theme.iconSize.sm} />
          <ThemedText style={styles.label} variant="label" color={met ? 'primaryStrong' : 'textMuted'}>
            {t('registration.' + key)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

import { View } from 'react-native';

import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { PASSWORD_STRENGTH_STEPS, passwordStrength } from '../model';

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', gap: theme.spacing.xs },
  segment: { flex: 1, height: 4, borderRadius: 2 },
}));

/** Weak → strong: danger, then accent, then the brand blue (no green in this market). */
const toneFor = (score: number): ColorRole => (score < 2 ? 'danger' : score < 3 ? 'accent' : 'primary');

/** Four-segment strength meter under a new-password field. */
export function PasswordStrength({ password }: { password: string }) {
  const styles = useStyles();
  const theme = useTheme();
  const { t } = useLocale();
  const score = passwordStrength(password);
  const tone = toneFor(score);
  return (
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
}

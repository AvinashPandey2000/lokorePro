import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { makeStyles } from '@/theme';

const STEPS = [1, 2, 3] as const;

interface Props {
  children: ReactNode;
  step?: (typeof STEPS)[number];
  title?: string;
  subtitle?: string;
  busy?: boolean;
}

const useStyles = makeStyles(theme => ({
  progress: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  segment: { flex: 1, height: theme.spacing.xs, borderRadius: theme.radius.pill, backgroundColor: theme.colors.surfaceMuted },
  active: { backgroundColor: theme.colors.primary },
  heading: { gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
}));

export function RegistrationScreen({ children, step, title, subtitle, busy }: Props) {
  const styles = useStyles();
  const { t } = useLocale();
  const label = step ? t(`auth.step${step}of3`) : undefined;

  return (
    <AuthScreen
      headerAction={<LanguageToggle outlined />}
      step={label}
      onBack={step && !busy ? () => router.back() : undefined}
    >
      {step ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={label}
          accessibilityValue={{ min: 0, max: STEPS.length, now: step }}
          style={styles.progress}
        >
          {STEPS.map(value => (
            <View key={value} style={[styles.segment, value <= step && styles.active]} />
          ))}
        </View>
      ) : null}
      {title ? (
        <View style={styles.heading}>
          <ThemedText variant="h1" align="center">{title}</ThemedText>
          {subtitle ? <ThemedText align="center" color="textMuted">{subtitle}</ThemedText> : null}
        </View>
      ) : null}
      {children}
    </AuthScreen>
  );
}

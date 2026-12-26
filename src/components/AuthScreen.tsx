import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useLocale } from '@/core/i18n/useLocale';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles, useTheme } from '@/theme';

import { Icon } from './Icon';
import { ScreenContainer } from './ScreenContainer';
import { ThemedText } from './ThemedText';

const LOGO = require('@assets/images/loctoreLogo2.png');

export interface AuthScreenProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  /** Content grouped with the subtitle (e.g. the OTP recipient). */
  headingFooter?: ReactNode;
  /** Replaces the default secure access badge in the brand row. */
  headerAction?: ReactNode;
  onBack?: () => void;
  step?: string;
}

const useStyles = makeStyles((theme) => ({
  card: {
    flexGrow: 1,
    width: '100%',
    backgroundColor: theme.colors.card,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  cardTablet: {
    flexGrow: 0,
    marginVertical: theme.spacing.xl,
    padding: theme.spacing.xxl,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadow.card,
  },
  tabletCenter: { flexGrow: 1, justifyContent: 'center' },
  // Phone: the card is full-bleed, so the safe areas match it instead of showing background bands.
  phoneRoot: { backgroundColor: theme.colors.card },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  brandRowWithNav: { marginBottom: theme.spacing.lg },
  logo: { width: 95, height: 30 },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    flexShrink: 1,
  },
  securePillText: { flexShrink: 1, letterSpacing: 0.48 },
  stepText: { letterSpacing: 0.52 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  stepNav: { marginBottom: theme.spacing.sm },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: theme.control.iconButton,
    minWidth: theme.control.iconButton,
  },
  heading: { marginBottom: theme.spacing.xl, gap: theme.spacing.sm },
}));

/** Shared frame for every intro/auth screen: logo, secure pill, back/step row, heading. */
export function AuthScreen({ children, title, subtitle, headingFooter, headerAction, onBack, step }: AuthScreenProps) {
  const theme = useTheme();
  const styles = useStyles();
  const isTablet = useIsTablet();
  const { t } = useLocale();

  return (
    <ScreenContainer
      maxWidth="form"
      style={isTablet ? undefined : styles.phoneRoot}
      contentContainerStyle={isTablet ? styles.tabletCenter : undefined}
    >
      <View style={[styles.card, isTablet && styles.cardTablet]}>
        <View style={[styles.brandRow, step ? styles.stepNav : onBack && styles.brandRowWithNav]}>
          <Image source={LOGO} style={styles.logo} contentFit="contain" tintColor={theme.colors.primary} accessibilityLabel="Loktoré" />
          {headerAction ?? (
            <View style={styles.securePill}>
              <Icon name="lock" size={15} color="primaryStrong" />
              <ThemedText variant="caption" weight="medium" color="primaryStrong" numberOfLines={2} style={styles.securePillText}>
                {t('auth.secureAccess')}
              </ThemedText>
            </View>
          )}
        </View>
        {onBack || step ? (
          <View style={[styles.navRow, !!step && styles.stepNav]}>
            {onBack ? (
              <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('common.back')} style={styles.back}>
                <Icon name="chevronLeft" size={theme.iconSize.lg} color="primary" />
                <ThemedText variant="bodyLg" color="primary">
                  {t('auth.back')}
                </ThemedText>
              </Pressable>
            ) : (
              <View />
            )}
            {step ? (
              <ThemedText variant="label" color="textMuted" style={styles.stepText}>
                {step}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
        {title ? (
          <View style={styles.heading}>
            <ThemedText variant="h1">{title}</ThemedText>
            {subtitle ? <ThemedText color="textMuted">{subtitle}</ThemedText> : null}
            {headingFooter}
          </View>
        ) : null}
        {children}
      </View>
    </ScreenContainer>
  );
}

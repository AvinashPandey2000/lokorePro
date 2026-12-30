import { router } from 'expo-router';
import { View } from 'react-native';

import { env } from '@/core/config/env';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useEarnings } from '@/features/earnings/hooks';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  // Informational, not an error: warning surface, no outline (design).
  notice: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.warningSurface,
  },
  noticeText: { flex: 1 },
  kpis: { flexDirection: 'row', gap: theme.spacing.sm },
  kpi: { flex: 1, width: 'auto', padding: theme.spacing.md, gap: theme.spacing.xs },
  list: { paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.lg },
  listTitle: {
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
}));

export default function EarningsScreen() {
  const { t, pick } = useLocale();
  if (env.authMode === 'mock') return <MockEarnings />;
  return (
    <AppShellScreen title={t('mobile.titleEarnings')} onBack={() => router.back()}>
      <Card padded={false}>
        <EmptyState
          icon="wallet"
          title={pick(['Revenus indisponibles dans l’application', 'Earnings unavailable in the app'])}
          message={pick(['Pour consulter vos relevés ou vérifier un versement, contactez votre centre.', 'Contact your center for statements or payout details.'])}
          action={<Button title={t('mobile.titleCenters')} variant="secondary" iconLeft="medicalHome" onPress={() => router.push('/centers')} />}
        />
      </Card>
    </AppShellScreen>
  );
}

function MockEarnings() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const earnings = useEarnings();
  return (
    <AppShellScreen title={t('mobile.titleEarnings')} subtitle={t('earnings.period')} onBack={() => router.back()}>
      <View style={styles.notice}>
        <Icon name="info" size={20} color="warning" />
        <ThemedText variant="label" weight="regular" color="warning" style={styles.noticeText}>
          {t('mobile.earnNotice')}
        </ThemedText>
      </View>
      <QueryState query={earnings} layout="dashboard">
        {(data) => (
          <>
            <View style={styles.kpis}>
              {data.kpis.map((kpi, index) => (
                <Card key={kpi.label[1]} reveal={index} style={styles.kpi}>
                  <ThemedText variant="bodyLg" weight="bold" numberOfLines={1} adjustsFontSizeToFit>
                    {kpi.value}
                  </ThemedText>
                  <ThemedText variant="caption" color="textMuted" numberOfLines={2}>
                    {pick(kpi.label)}
                  </ThemedText>
                </Card>
              ))}
            </View>
            <Card padded={false} reveal={3} style={styles.list}>
              <ThemedText variant="title" accessibilityRole="header" style={styles.listTitle}>
                {t('mobile.earnRecent')}
              </ThemedText>
              {data.rows.map((row, index) => (
                <ListRow
                  key={row.id}
                  title={row.patient}
                  subtitle={`${pick(row.act)} · ${pick(row.date)}`}
                  last={index === data.rows.length - 1}
                  trailing={<ThemedText weight="bold">{row.amount}</ThemedText>}
                />
              ))}
            </Card>
          </>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

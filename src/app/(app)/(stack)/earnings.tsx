import { router } from 'expo-router';

import { Banner } from '@/components/Banner';
import { Card } from '@/components/Card';
import { FluidGrid } from '@/components/FluidGrid';
import type { IconName } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import type { IconTileTone } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { StatCard } from '@/components/StatCard';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useEarnings } from '@/features/earnings/hooks';

const KPI_ICONS: readonly IconName[] = ['wallet', 'calendar', 'activity'];
const KPI_TONES: readonly IconTileTone[] = ['brand', 'info', 'accent'];

export default function EarningsScreen() {
  const { t, pick } = useLocale();
  const earnings = useEarnings();
  return (
    <AppShellScreen title={t('mobile.titleEarnings')} subtitle={t('earnings.period')} onBack={() => router.back()}>
      <Banner tone="info" message={t('mobile.earnNotice')} />
      <QueryState query={earnings}>
        {(data) => (
          <>
            <FluidGrid tabletCols={3}>
              {data.kpis.map((kpi, index) => (
                <StatCard key={kpi.label[1]} reveal={index} icon={KPI_ICONS[index] ?? 'wallet'} value={kpi.value} label={pick(kpi.label)} tone={KPI_TONES[index] ?? 'brand'} />
              ))}
            </FluidGrid>
            <Card elevated reveal={3}>
              <SectionHeader title={t('mobile.earnRecent')} />
              {data.rows.map((row, index) => (
                <ListRow
                  key={row.id}
                  title={row.patient}
                  subtitle={`${pick(row.act)} · ${pick(row.date)}`}
                  last={index === data.rows.length - 1}
                  leading={<IconTile icon="cash" />}
                  trailing={
                    <ThemedText weight="bold" color="primaryStrong">
                      {row.amount}
                    </ThemedText>
                  }
                />
              ))}
            </Card>
          </>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

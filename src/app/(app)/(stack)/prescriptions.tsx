import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { FluidGrid } from '@/components/FluidGrid';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { StatCard } from '@/components/StatCard';
import type { IconTileTone } from '@/components/IconTile';
import { TextField } from '@/components/TextField';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { usePatient } from '@/features/patients/hooks';
import { useCreatePrescriptionDraft, usePrescriptionKpis, usePrescriptions } from '@/features/prescriptions/hooks';
import {
  countPrescriptions,
  filterPrescriptions,
  PRESCRIPTION_FILTERS,
  PRESCRIPTION_STATUS,
} from '@/features/prescriptions/model';
import type { PrescriptionFilter } from '@/features/prescriptions/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { makeStyles } from '@/theme';

const KPI_TONES: readonly IconTileTone[] = ['brand', 'info', 'warning', 'accent'];

const useStyles = makeStyles((theme) => ({
  filterScroll: { flexGrow: 0 },
  filters: { gap: theme.spacing.sm },
}));

export default function PrescriptionsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { patientId } = useLocalSearchParams<{ patientId?: string }>();
  const focus = usePatient(patientId).data;
  const prescriptions = usePrescriptions();
  const kpis = usePrescriptionKpis();
  const createDraft = useCreatePrescriptionDraft();
  const [filter, setFilter] = useState<PrescriptionFilter>('all');
  const [query, setQuery] = useState<string | null>(null);
  // Pre-filter on the patient the screen was opened for, until the user types.
  const effectiveQuery = query ?? focus?.name ?? '';
  const debouncedQuery = useDebouncedValue(effectiveQuery);

  return (
    <AppShellScreen
      title={t('mobile.titleRx')}
      subtitle={focus ? `${t('mobile.rxFor')} ${focus.name}` : t('mobile.rxSub')}
      onBack={() => router.back()}
    >
      <Banner tone="info" message={t('mobile.rxNotice')} />
      <Button
        title={t('mobile.writeRx')}
        iconLeft="edit"
        loading={createDraft.isPending}
        onPress={() =>
          createDraft.mutate(patientId, {
            onSuccess: () => showToast({ tone: 'info', title: t('mobile.rxDraftToast') }),
            onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
          })
        }
      />
      {kpis.data ? (
        <FluidGrid>
          {kpis.data.map((kpi, index) => (
            <StatCard key={kpi.label[1]} reveal={index} icon={kpi.icon} value={kpi.value} label={pick(kpi.label)} tone={KPI_TONES[index] ?? 'brand'} />
          ))}
        </FluidGrid>
      ) : null}
      <TextField
        accessibilityLabel={t('mobile.searchRx')}
        placeholder={t('mobile.searchRx')}
        value={effectiveQuery}
        onChangeText={setQuery}
        leftIcon="search"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        {PRESCRIPTION_FILTERS.map((key) => (
          <Chip
            key={key}
            label={key === 'all' ? t('mobile.subAll') : pick(PRESCRIPTION_STATUS[key].label)}
            count={countPrescriptions(prescriptions.data ?? [], key)}
            active={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
      </ScrollView>
      <QueryState query={prescriptions}>
        {(data) => {
          const rows = filterPrescriptions(data, { filter, query: debouncedQuery });
          return (
            <Card elevated>
              <SectionHeader title={t('mobile.rxList')} subtitle={t('prescriptions.count', { count: rows.length })} />
              {rows.length === 0 ? (
                <EmptyState icon="clipboard" title={t('mobile.emptyRx')} message={t('mobile.emptyRxHint')} />
              ) : (
                rows.map((rx, index) => (
                  <ListRow
                    key={rx.id}
                    title={rx.patient}
                    subtitle={`${pick(rx.summary)} · ${rx.date} · ${rx.site}`}
                    last={index === rows.length - 1}
                    leading={<Avatar name={rx.patient} initials={rx.ini} tone="muted" />}
                    trailing={<Badge label={pick(PRESCRIPTION_STATUS[rx.status].label)} tone={PRESCRIPTION_STATUS[rx.status].tone} />}
                    showChevron
                    onPress={() => router.push({ pathname: '/patient/[id]', params: { id: rx.patientId } })}
                  />
                ))
              )}
            </Card>
          );
        }}
      </QueryState>
    </AppShellScreen>
  );
}

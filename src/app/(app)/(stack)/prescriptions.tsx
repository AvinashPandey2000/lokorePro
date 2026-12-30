import { env } from '@/core/config/env';
import { ProviderAgenda } from '@/features/appointments/components/ProviderAgenda';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { Badge } from '@/components/Badge';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { FluidGrid } from '@/components/FluidGrid';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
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

const useStyles = makeStyles((theme) => ({
  filterScroll: { flexGrow: 0 },
  filters: { gap: theme.spacing.sm },
  kpi: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md },
  kpiText: { flex: 1, minWidth: 0 },
  list: { paddingVertical: theme.spacing.xs },
  listHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: theme.spacing.sm, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.xs },
  listTitle: { flex: 1, minWidth: 0 },
}));

export default function PrescriptionsScreen() {
  return env.authMode === 'live' ? <ProviderAgenda prescriptions /> : <MockPrescriptionsScreen />;
}

function MockPrescriptionsScreen() {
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
      <Button
        title={t('mobile.writeRx')}
        iconLeft="plus"
        loading={createDraft.isPending}
        onPress={() =>
          createDraft.mutate(patientId, {
            onSuccess: () => showToast({ tone: 'info', title: t('mobile.rxDraftToast') }),
            onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
          })
        }
      />
      <Banner tone="info" message={t('mobile.rxNotice')} />
      {kpis.isPending ? <SkeletonList layout="stats" /> : kpis.data ? (
        <FluidGrid>
          {kpis.data.map((kpi, index) => (
            <Card key={kpi.label[1]} reveal={index} padded={false}>
              <View accessible accessibilityLabel={`${pick(kpi.label)}: ${kpi.value}`} style={styles.kpi}>
                <IconTile icon={kpi.icon} size={36} />
                <View style={styles.kpiText}>
                  <ThemedText variant="title" weight="bold" numberOfLines={1}>
                    {kpi.value}
                  </ThemedText>
                  <ThemedText variant="caption" color="textMuted" numberOfLines={1}>
                    {pick(kpi.label)}
                  </ThemedText>
                </View>
              </View>
            </Card>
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
      <QueryState query={prescriptions} layout="agenda">
        {(data) => {
          const rows = filterPrescriptions(data, { filter, query: debouncedQuery });
          return (
            <Card style={styles.list}>
              <View style={styles.listHead}>
                <ThemedText variant="title" accessibilityRole="header" style={styles.listTitle}>
                  {t('mobile.rxList')}
                </ThemedText>
                <ThemedText variant="caption" color="textMuted">
                  {t('prescriptions.count', { count: rows.length })}
                </ThemedText>
              </View>
              {rows.length === 0 ? (
                <EmptyState icon="clipboard" title={t('mobile.emptyRx')} message={t('mobile.emptyRxHint')} />
              ) : (
                rows.map((rx, index) => (
                  <ListRow
                    key={rx.id}
                    title={rx.patient}
                    subtitle={`${pick(rx.summary)} · ${rx.date}`}
                    last={index === rows.length - 1}
                    leading={<IconTile icon="clipboard" size={40} />}
                    trailing={<Badge label={pick(PRESCRIPTION_STATUS[rx.status].label)} tone={PRESCRIPTION_STATUS[rx.status].tone} />}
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

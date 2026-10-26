import { router } from 'expo-router';
import { useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { Banner } from '@/components/Banner';
import { useLocale } from '@/core/i18n/useLocale';
import { usePatients } from '@/features/patients/hooks';
import { filterPatients } from '@/features/patients/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export default function PatientsScreen() {
  const { t, pick } = useLocale();
  const patients = usePatients();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);

  return (
    <AppShellScreen title={t('mobile.titlePatients')} subtitle={patients.data ? t('patients.fileCount', { count: patients.data.length }) : undefined}>
      <Banner tone="info" message={t('mobile.patientsNotice')} />
      <TextField
        accessibilityLabel={t('mobile.searchPatient')}
        placeholder={t('mobile.searchPatient')}
        value={query}
        onChangeText={setQuery}
        leftIcon="search"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <QueryState query={patients}>
        {(data) => {
          const rows = filterPatients(data, debouncedQuery);
          return (
            <Card elevated>
              {rows.length === 0 ? (
                <EmptyState icon="users" title={debouncedQuery ? t('common.noResults') : t('mobile.emptyPatients')} />
              ) : (
                rows.map((patient, index) => (
                  <ListRow
                    key={patient.id}
                    title={patient.name}
                    subtitle={`${patient.meta} · ${pick(patient.reason)} · ${t('patients.visitCount', { count: Number(patient.visits) })}`}
                    meta={pick(patient.lastVisit)}
                    last={index === rows.length - 1}
                    leading={<Avatar name={patient.name} initials={patient.ini} />}
                    showChevron
                    onPress={() => router.push({ pathname: '/patient/[id]', params: { id: patient.id } })}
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

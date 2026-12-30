import { router } from 'expo-router';
import { useState } from 'react';
import { env } from '@/core/config/env';
import { ListRow } from '@/components/ListRow';
import { ProviderPatients } from '@/features/patients/ProviderPatients';
import { Avatar } from '@/components/Avatar';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { useLocale } from '@/core/i18n/useLocale';
import { usePatients } from '@/features/patients/hooks';
import { filterPatients } from '@/features/patients/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export default function PatientsScreen() {
  return env.authMode === 'live' ? <ProviderPatients /> : <MockPatients />;
}

function MockPatients() {
  const { t, pick } = useLocale();
  const patients = usePatients();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);

  return (
    <AppShellScreen
      title={t('mobile.titlePatients')}
      subtitle={patients.data ? t('patients.fileCount', { count: patients.data.length }) : undefined}
    >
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
      <MetaText icon="info">{t('mobile.patientsNotice')}</MetaText>
      <QueryState query={patients} layout="people">
        {data => {
          const rows = filterPatients(data, debouncedQuery, patient => pick(patient.reason));
          return (
            <Card elevated>
              {rows.length === 0 ? (
                <EmptyState
                  icon="users"
                  title={debouncedQuery ? t('common.noResults') : t('mobile.emptyPatients')}
                />
              ) : (
                rows.map((patient, index) => (
                  <ListRow
                    key={patient.id}
                    title={patient.name}
                    leading={<Avatar name={patient.name} initials={patient.ini} tone="muted" />}
                    subtitle={[
                      patient.allergy && t('mobile.pdAllergy'),
                      patient.meta,
                      pick(patient.reason),
                      t('patients.lastVisit') + ' ' + pick(patient.lastVisit),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    trailing={
                      patient.allergy ? <Icon name="alertCircle" filled size={16} color="danger" /> : null
                    }
                    showChevron
                    last={index === rows.length - 1}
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

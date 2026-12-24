import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { usePatients } from '@/features/patients/hooks';
import { filterPatients } from '@/features/patients/model';
import type { Patient } from '@/features/patients/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  list: { paddingVertical: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.control.iconButton,
  },
  divider: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  pressed: { opacity: theme.opacity.pressed },
  body: { flex: 1, minWidth: 0, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  last: { flexShrink: 0, maxWidth: '36%', alignItems: 'flex-end', gap: 2 },
}));

function PatientRow({ patient, first }: { patient: Patient; first: boolean }) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const subtitle = `${patient.meta} · ${pick(patient.reason)}`;
  const label = [patient.name, patient.allergy ? t('mobile.pdAllergy') : '', subtitle, `${t('patients.lastVisit')} ${pick(patient.lastVisit)}`]
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/patient/[id]', params: { id: patient.id } })}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, !first && styles.divider, pressed && styles.pressed]}
    >
      <Avatar name={patient.name} initials={patient.ini} tone="muted" />
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <ThemedText weight="semibold" numberOfLines={1} style={styles.name}>
            {patient.name}
          </ThemedText>
          {patient.allergy ? <Icon name="alertCircle" filled size={15} color="danger" /> : null}
        </View>
        <ThemedText variant="caption" color="textMuted" numberOfLines={2}>
          {subtitle}
        </ThemedText>
      </View>
      <View style={styles.last}>
        <ThemedText variant="caption" color="textSubtle" numberOfLines={1}>
          {t('patients.lastVisit')}
        </ThemedText>
        <ThemedText variant="label" weight="semibold" color="textBody" numberOfLines={1}>
          {pick(patient.lastVisit)}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export default function PatientsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const patients = usePatients();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);

  return (
    <AppShellScreen title={t('mobile.titlePatients')} subtitle={patients.data ? t('patients.fileCount', { count: patients.data.length }) : undefined}>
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
      <QueryState query={patients}>
        {(data) => {
          const rows = filterPatients(data, debouncedQuery, (patient) => pick(patient.reason));
          return (
            <Card elevated style={styles.list}>
              {rows.length === 0 ? (
                <EmptyState icon="users" title={debouncedQuery ? t('common.noResults') : t('mobile.emptyPatients')} />
              ) : (
                rows.map((patient, index) => <PatientRow key={patient.id} patient={patient} first={index === 0} />)
              )}
            </Card>
          );
        }}
      </QueryState>
    </AppShellScreen>
  );
}

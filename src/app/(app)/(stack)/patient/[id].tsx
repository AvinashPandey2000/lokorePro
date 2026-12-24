import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { withScreenErrorBoundary } from '@/components/ErrorBoundary';
import { FluidGrid } from '@/components/FluidGrid';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useAppointments, useStartConsultation } from '@/features/appointments/hooks';
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE } from '@/features/appointments/model';
import { usePatient, usePatientClinical } from '@/features/patients/hooks';
import { usePrescriptions } from '@/features/prescriptions/hooks';
import { PRESCRIPTION_STATUS } from '@/features/prescriptions/model';
import { avatarSize, makeStyles } from '@/theme';

type TabKey = 'summary' | 'visits' | 'rx' | 'appointments';

const useStyles = makeStyles((theme) => ({
  head: { gap: theme.spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grow: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
  chrome: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md },
  allergy: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
    backgroundColor: theme.colors.dangerSurface,
  },
  allergyText: { flex: 1, gap: 2 },
  listCard: { paddingVertical: 0 },
  vital: { padding: theme.spacing.md, borderRadius: theme.radius.md, backgroundColor: theme.colors.surfaceMuted, gap: 2 },
}));

function PatientDetailScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const patient = usePatient(id);
  const clinical = usePatientClinical(id);
  const appointments = useAppointments();
  const prescriptions = usePrescriptions();
  const startConsult = useStartConsultation();
  const [tab, setTab] = useState<TabKey>('summary');

  const name = patient.data?.name;
  const visits = (appointments.data ?? []).filter((appt) => appt.name === name);
  const rxs = (prescriptions.data ?? []).filter((rx) => rx.patientId === id);

  const visitRows = (onPress: (apptId: string) => void, compact: boolean) =>
    visits.length === 0 ? (
      <EmptyState icon={compact ? 'calendar' : 'stethoscope'} title={compact ? t('mobile.emptyAppts') : t('mobile.emptyConsults')} />
    ) : (
      visits.map((appt, index) => (
        <ListRow
          key={appt.id}
          title={compact ? appt.time : `${appt.time} · ${pick(appt.act)}`}
          subtitle={compact ? `${pick(appt.act)} · ${appt.site}` : `${appt.site} · ${pick(APPOINTMENT_TYPE[appt.type].label)}`}
          last={index === visits.length - 1}
          showChevron
          trailing={<Badge label={pick(APPOINTMENT_STATUS[appt.st].label)} tone={APPOINTMENT_STATUS[appt.st].tone} icon={APPOINTMENT_STATUS[appt.st].icon} />}
          onPress={() => onPress(appt.id)}
        />
      ))
    );
  const openAppointment = (apptId: string) => router.push({ pathname: '/appointment/[id]', params: { id: apptId } });

  return (
    <AppShellScreen
      title={t('mobile.titlePatient')}
      subtitle={patient.data ? `${patient.data.meta} · ${patient.data.site}` : undefined}
      onBack={() => router.back()}
      chrome={
        <View style={styles.chrome}>
          <UnderlineTabs
            tabs={[
              { key: 'summary', label: t('mobile.pdSynth') },
              { key: 'visits', label: t('mobile.pdCons'), count: visits.length },
              { key: 'rx', label: t('mobile.titleRx'), count: rxs.length },
              { key: 'appointments', label: t('mobile.tabAppts'), count: visits.length },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
      }
    >
      <QueryState query={patient}>
        {(data) => (
          <>
            <Card elevated style={styles.head}>
              <View style={styles.headRow}>
                <Avatar name={data.name} initials={data.ini} size={avatarSize.lg} />
                <View style={styles.headText}>
                  <ThemedText variant="title">{data.name}</ThemedText>
                  <MetaText icon="phone" variant="label" color="textBody" iconColor="textSubtle">
                    {data.phone}
                  </MetaText>
                  <MetaText icon="idCard" variant="label" color="textBody" iconColor="textSubtle">
                    {t('patients.fileRef', { ref: data.id.toUpperCase() })}
                  </MetaText>
                </View>
              </View>
              <View style={styles.chips}>
                <Badge label={pick(data.ins)} tone="info" icon="insurance" />
                <Badge label={t('patients.visitCount', { count: Number(data.visits) })} tone="neutral" />
              </View>
            </Card>
            {data.allergy ? (
              <View accessibilityRole="alert" style={styles.allergy}>
                <Icon name="alertCircle" size={20} color="danger" />
                <View style={styles.allergyText}>
                  <ThemedText weight="semibold" color="danger">
                    {t('mobile.pdAllergy')}
                  </ThemedText>
                  <ThemedText variant="label" weight="regular" color="danger">
                    {pick(data.allergy)}
                  </ThemedText>
                </View>
              </View>
            ) : null}
            <View style={styles.actions}>
              <View style={styles.grow}>
                <Button
                  title={t('mobile.startConsult')}
                  loading={startConsult.isPending}
                  onPress={() =>
                    startConsult.mutate(data.id, {
                      onSuccess: () => showToast({ tone: 'success', title: t('mobile.consultStarted', { name: data.name }) }),
                      onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
                    })
                  }
                />
              </View>
              <View style={styles.grow}>
                <Button title={t('mobile.writeRx')} variant="secondary" onPress={() => router.push({ pathname: '/prescriptions', params: { patientId: data.id } })} />
              </View>
            </View>
            <Button title={t('mobile.planAppt')} variant="secondary" onPress={() => showToast({ tone: 'info', title: t('mobile.planApptToast') })} />
            {tab === 'summary' ? (
              <>
                <Card reveal={1}>
                  <SectionHeader title={t('mobile.pdVitals')} />
                  {clinical.data && clinical.data.vitals.length > 0 ? (
                    <FluidGrid>
                      {clinical.data.vitals.map((vital) => (
                        <View key={vital.label[1]} style={styles.vital}>
                          <ThemedText variant="caption" color="textMuted">
                            {pick(vital.label)}
                          </ThemedText>
                          <ThemedText variant="title">{vital.value}</ThemedText>
                        </View>
                      ))}
                    </FluidGrid>
                  ) : (
                    <ThemedText color="textMuted">{t('patients.noVitals')}</ThemedText>
                  )}
                </Card>
                <Card reveal={2}>
                  <SectionHeader title={t('mobile.pdProblems')} />
                  {clinical.data && clinical.data.problems.length > 0 ? (
                    clinical.data.problems.map((problem, index, list) => (
                      <ListRow
                        key={problem.label[1]}
                        title={pick(problem.label)}
                        subtitle={pick(problem.since)}
                        leading={<IconTile icon="history" tone={problem.active ? 'warning' : 'muted'} size={32} round />}
                        last={index === list.length - 1}
                        trailing={<Badge label={problem.active ? t('patients.active') : t('patients.resolved')} tone={problem.active ? 'warning' : 'neutral'} />}
                      />
                    ))
                  ) : (
                    <ThemedText color="textMuted">{t('mobile.pdNoProblems')}</ThemedText>
                  )}
                </Card>
                <MetaText icon="info">{t('mobile.pdDiagNotice')}</MetaText>
              </>
            ) : null}
            {tab === 'visits' ? <Card style={styles.listCard}>{visitRows(openAppointment, false)}</Card> : null}
            {tab === 'appointments' ? <Card style={styles.listCard}>{visitRows(openAppointment, true)}</Card> : null}
            {tab === 'rx' ? (
              <Card style={styles.listCard}>
                {rxs.length === 0 ? (
                  <EmptyState icon="clipboard" title={t('mobile.emptyRx')} />
                ) : (
                  rxs.map((rx, index) => (
                    <ListRow
                      key={rx.id}
                      title={pick(rx.summary)}
                      subtitle={`${rx.date} · ${rx.site}`}
                      last={index === rxs.length - 1}
                      trailing={<Badge label={pick(PRESCRIPTION_STATUS[rx.status].label)} tone={PRESCRIPTION_STATUS[rx.status].tone} icon="fileText" />}
                      showChevron
                      onPress={() => router.push({ pathname: '/prescriptions', params: { patientId: data.id } })}
                    />
                  ))
                )}
              </Card>
            ) : null}
          </>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

export default withScreenErrorBoundary(PatientDetailScreen, 'PatientDetail');

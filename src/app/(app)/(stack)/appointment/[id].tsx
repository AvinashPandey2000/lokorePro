import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { withScreenErrorBoundary } from '@/components/ErrorBoundary';
import type { IconName } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import type { IconTileTone } from '@/components/IconTile';
import { InfoRow } from '@/components/InfoRow';
import { ListRow } from '@/components/ListRow';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import {
  useAppointment,
  useAppointmentTimeline,
  useRequestReschedule,
  useStartConsultation,
  useUpdateAppointmentStatus,
} from '@/features/appointments/hooks';
import { APPOINTMENT_STATUS, isActionable } from '@/features/appointments/model';
import type { AppointmentStatus } from '@/features/appointments/model';
import { usePatients } from '@/features/patients/hooks';
import { findPatientByName } from '@/features/patients/model';
import { avatarSize, makeStyles } from '@/theme';

// Timeline events read by icon + label, never colour alone.
const TIMELINE_ICON: Record<'success' | 'info' | 'warning' | 'danger', { icon: IconName; tone: IconTileTone }> = {
  success: { icon: 'checkCircle', tone: 'brand' },
  info: { icon: 'info', tone: 'info' },
  warning: { icon: 'clock', tone: 'warning' },
  danger: { icon: 'alertCircle', tone: 'danger' },
};

const useStyles = makeStyles((theme) => ({
  head: { gap: theme.spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grow: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
}));

function AppointmentDetailScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const appointment = useAppointment(id);
  const timeline = useAppointmentTimeline(id);
  const patients = usePatients().data;
  const updateStatus = useUpdateAppointmentStatus();
  const reschedule = useRequestReschedule();
  const startConsult = useStartConsultation();
  const busy = updateStatus.isPending || reschedule.isPending || startConsult.isPending;
  const fail = () => showToast({ tone: 'danger', title: t('errors.actionFailed') });

  const setStatus = (status: AppointmentStatus, message: string) =>
    updateStatus.mutate({ id: id ?? '', status }, { onSuccess: () => showToast({ tone: 'success', title: message }), onError: fail });

  return (
    <AppShellScreen
      title={t('mobile.titleApptDetail')}
      subtitle={appointment.data ? `${appointment.data.time} · ${appointment.data.site}` : undefined}
      onBack={() => router.back()}
    >
      <QueryState query={appointment}>
        {(appt) => {
          const status = APPOINTMENT_STATUS[appt.st];
          const patient = findPatientByName(patients, appt.name);
          const rows: { icon: IconName; label: string; value: string }[] = [
            { icon: 'stethoscope', label: t('appointments.fieldAct'), value: pick(appt.act) },
            { icon: 'clock', label: t('appointments.fieldTime'), value: `${appt.time} · ${appt.dur}` },
            { icon: 'doctor', label: t('appointments.fieldPractitioner'), value: appt.pro },
            { icon: 'mapPin', label: t('mobile.apptFieldSite'), value: `Atlas — ${appt.site}` },
            { icon: 'cash', label: t('appointments.fieldPrice'), value: appt.price },
          ];
          return (
            <>
              <Card elevated style={styles.head}>
                <View style={styles.headRow}>
                  <Avatar name={appt.name} initials={appt.ini} size={avatarSize.lg} />
                  <View style={styles.headText}>
                    <ThemedText variant="title">{appt.name}</ThemedText>
                    <MetaText icon="idCard">{t('appointments.patientFile', { ref: appt.id.toUpperCase() })}</MetaText>
                  </View>
                </View>
                <View style={styles.chips}>
                  <Badge label={pick(status.label)} tone={status.tone} icon={status.icon} />
                  <Badge label={pick(appt.ins)} tone="neutral" />
                </View>
              </Card>
              <Card elevated reveal={1}>
                {rows.map((row, index) => (
                  <InfoRow key={row.label} icon={row.icon} label={row.label} value={row.value} last={index === rows.length - 1} />
                ))}
              </Card>
              <View style={styles.actions}>
                {appt.st === 'pending' ? (
                  <View style={styles.grow}>
                    <Button title={t('mobile.confirm')} disabled={busy} loading={updateStatus.isPending} onPress={() => setStatus('confirmed', t('mobile.apptConfirmed'))} />
                  </View>
                ) : null}
                {appt.st === 'confirmed' ? (
                  <View style={styles.grow}>
                    <Button
                      title={t('mobile.startConsult')}
                      disabled={busy}
                      loading={startConsult.isPending}
                      onPress={() =>
                        startConsult.mutate(appt.id, {
                          onSuccess: () => showToast({ tone: 'success', title: t('mobile.consultStarted', { name: appt.name }) }),
                          onError: fail,
                        })
                      }
                    />
                  </View>
                ) : null}
                {patient ? (
                  <View style={styles.grow}>
                    <Button title={t('mobile.openFile')} variant="secondary" onPress={() => router.push({ pathname: '/patient/[id]', params: { id: patient.id } })} />
                  </View>
                ) : null}
              </View>
              <Button
                title={t('mobile.writeRx')}
                variant="secondary"
                onPress={() => router.push(patient ? { pathname: '/prescriptions', params: { patientId: patient.id } } : '/prescriptions')}
              />
              <Card elevated reveal={2}>
                <SectionHeader title={t('mobile.timeline')} />
                {(timeline.data ?? []).map((event, index, list) => (
                  <ListRow
                    key={event.at}
                    title={pick(event.label)}
                    subtitle={event.at}
                    last={index === list.length - 1}
                    leading={<IconTile icon={TIMELINE_ICON[event.tone].icon} tone={TIMELINE_ICON[event.tone].tone} size={32} round />}
                  />
                ))}
              </Card>
              {isActionable(appt.st) ? (
                <>
                  <Button
                    title={t('mobile.reschedule')}
                    variant="secondary"
                    disabled={busy}
                    loading={reschedule.isPending}
                    onPress={() => reschedule.mutate(appt.id, { onSuccess: () => showToast({ tone: 'success', title: t('mobile.apptRescheduled') }), onError: fail })}
                  />
                  <Button title={t('mobile.cancel')} variant="destructive" disabled={busy} onPress={() => setStatus('cancelled', t('mobile.apptCancelled'))} />
                </>
              ) : null}
            </>
          );
        }}
      </QueryState>
    </AppShellScreen>
  );
}

export default withScreenErrorBoundary(AppointmentDetailScreen, 'AppointmentDetail');

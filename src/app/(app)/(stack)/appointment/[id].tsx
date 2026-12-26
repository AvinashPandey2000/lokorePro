import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { env } from '@/core/config/env';
import { ProviderDetail } from '@/features/appointments/components/ProviderAgenda';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { withScreenErrorBoundary } from '@/components/ErrorBoundary';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { QueryState } from '@/components/QueryState';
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
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE, appointmentDayLabel, isActionable } from '@/features/appointments/model';
import type { AppointmentStatus } from '@/features/appointments/model';
import { usePatients } from '@/features/patients/hooks';
import { findPatientByName } from '@/features/patients/model';
import { avatarSize, iconSize, makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

// Timeline dot per event tone; every event also carries its own label.
const TIMELINE_DOT: Record<'success' | 'info' | 'warning' | 'danger', ColorRole> = {
  info: 'primary',
  success: 'brandBright',
  warning: 'accent',
  danger: 'danger',
};

const useStyles = makeStyles((theme) => ({
  head: { gap: theme.spacing.xs },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingBottom: theme.spacing.sm },
  headText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.control.iconButton,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
  factIcon: { width: 22 },
  factLabel: { width: 96 },
  factValue: { flex: 1, minWidth: 0, textAlign: 'right' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grow: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
  timeline: { marginTop: theme.spacing.sm },
  event: { flexDirection: 'row', gap: theme.spacing.md },
  rail: { width: 14, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: theme.spacing.xs },
  line: { flex: 1, width: 2, backgroundColor: theme.colors.borderSubtle },
  eventText: { flex: 1, gap: theme.spacing.xs, paddingBottom: theme.spacing.lg },
}));

function AppointmentDetailScreen() {
  const styles = useStyles();
  const theme = useTheme();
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
    <AppShellScreen title={t('mobile.titleApptDetail')} onBack={() => router.back()}>
      <QueryState query={appointment}>
        {(appt) => {
          const status = APPOINTMENT_STATUS[appt.st];
          const type = APPOINTMENT_TYPE[appt.type];
          const patient = findPatientByName(patients, appt.name);
          const rows: { icon: IconName; label: string; value: string }[] = [
            { icon: 'stethoscope', label: t('appointments.fieldAct'), value: pick(appt.act) },
            { icon: 'doctor', label: t('appointments.fieldPractitioner'), value: appt.pro },
            { icon: 'clock', label: t('appointments.fieldTime'), value: `${pick(appointmentDayLabel(appt.day))} · ${appt.time} · ${appt.dur}` },
            { icon: 'mapPin', label: t('mobile.apptFieldSite'), value: `Atlas — ${appt.site}` },
            { icon: type.icon, label: t('mobile.apptFieldType'), value: pick(type.label) },
            { icon: 'cash', label: t('appointments.fieldPrice'), value: appt.price },
            { icon: 'insurance', label: t('appointments.fieldInsurance'), value: pick(appt.ins) },
          ];
          const events = timeline.data ?? [];
          return (
            <>
              <Card elevated style={styles.head}>
                <View style={styles.headRow}>
                  <Avatar name={appt.name} initials={appt.ini} size={avatarSize.lg} />
                  <View style={styles.headText}>
                    <ThemedText variant="title">{appt.name}</ThemedText>
                    <ThemedText variant="caption" color="textMuted">
                      {t('appointments.patientFile', { ref: (patient?.id ?? appt.id).toUpperCase() })}
                    </ThemedText>
                  </View>
                  <Badge label={pick(status.label)} tone={status.tone} icon={status.icon} />
                </View>
                {rows.map((row) => (
                  <View key={row.label} accessible accessibilityLabel={`${row.label}: ${row.value}`} style={styles.fact}>
                    <Icon name={row.icon} size={iconSize.md} color="primary" style={styles.factIcon} />
                    <ThemedText variant="label" weight="regular" color="textMuted" style={styles.factLabel}>
                      {row.label}
                    </ThemedText>
                    <ThemedText weight="medium" style={styles.factValue}>
                      {row.value}
                    </ThemedText>
                  </View>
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
              {appt.st !== 'cancelled' ? (
                <Button
                  title={t('mobile.writeRx')}
                  variant="secondary"
                  onPress={() => router.push(patient ? { pathname: '/prescriptions', params: { patientId: patient.id } } : '/prescriptions')}
                />
              ) : null}
              <Card reveal={1}>
                <ThemedText variant="title">{t('mobile.timeline')}</ThemedText>
                <View style={styles.timeline}>
                  {events.map((event, index) => (
                    <View key={event.at} style={styles.event}>
                      <View style={styles.rail}>
                        <View style={[styles.dot, { backgroundColor: theme.colors[TIMELINE_DOT[event.tone]] }]} />
                        {index < events.length - 1 ? <View style={styles.line} /> : null}
                      </View>
                      <View style={styles.eventText}>
                        <ThemedText weight="medium">{pick(event.label)}</ThemedText>
                        <ThemedText variant="caption" color="textMuted">
                          {event.at}
                        </ThemedText>
                      </View>
                    </View>
                  ))}
                </View>
              </Card>
              {isActionable(appt.st) ? (
                <View style={styles.actions}>
                  <View style={styles.grow}>
                    <Button
                      title={t('mobile.reschedule')}
                      variant="secondary"
                      disabled={busy}
                      loading={reschedule.isPending}
                      onPress={() => reschedule.mutate(appt.id, { onSuccess: () => showToast({ tone: 'success', title: t('mobile.apptRescheduled') }), onError: fail })}
                    />
                  </View>
                  <View style={styles.grow}>
                    <Button
                      title={t('mobile.cancel')}
                      variant="dangerSoft"
                      disabled={busy}
                      onPress={() => setStatus('cancelled', t('mobile.apptCancelled'))}
                    />
                  </View>
                </View>
              ) : null}
            </>
          );
        }}
      </QueryState>
    </AppShellScreen>
  );
}

export default withScreenErrorBoundary(env.authMode === 'live' ? ProviderDetail : AppointmentDetailScreen, 'AppointmentDetail');

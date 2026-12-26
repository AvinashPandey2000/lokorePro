import { router } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import type { IconName } from '@/components/Icon';
import { Icon } from '@/components/Icon';
import { MetaText } from '@/components/MetaText';
import { Sheet } from '@/components/Sheet';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { findPatientByName } from '@/features/patients/model';
import { usePatients } from '@/features/patients/hooks';
import { avatarSize, makeStyles } from '@/theme';

import { useRequestReschedule, useStartConsultation, useUpdateAppointmentStatus } from '../hooks';
import { APPOINTMENT_STATUS, APPOINTMENT_TYPE, isActionable } from '../model';
import type { Appointment } from '../model';

const useStyles = makeStyles((theme) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grow: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    minHeight: theme.control.iconButton,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
  factLabel: { width: 70 },
  factValue: { flex: 1, minWidth: 0, textAlign: 'right' },
}));

export interface AppointmentSheetProps {
  /** The tapped appointment, or null when closed. */
  appointment: Appointment | null;
  onClose: () => void;
}

/** Quick view of one appointment with its next actions (web portal's drawer). */
export function AppointmentSheet({ appointment, onClose }: AppointmentSheetProps) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const patients = usePatients().data;
  const updateStatus = useUpdateAppointmentStatus();
  const reschedule = useRequestReschedule();
  const startConsult = useStartConsultation();

  if (!appointment) {
    return <Sheet visible={false} onClose={onClose} title={t('mobile.apptSheetTitle')} closeLabel={t('common.close')}>{null}</Sheet>;
  }

  const status = APPOINTMENT_STATUS[appointment.st];
  const type = APPOINTMENT_TYPE[appointment.type];
  const patient = findPatientByName(patients, appointment.name);
  const busy = updateStatus.isPending || reschedule.isPending || startConsult.isPending;
  const fields: { icon: IconName; label: string; value: string }[] = [
    { icon: 'stethoscope', label: t('mobile.apptFieldReason'), value: pick(appointment.act) },
    { icon: 'mapPin', label: t('mobile.apptFieldSite'), value: `Atlas — ${appointment.site}` },
    { icon: type.icon, label: t('mobile.apptFieldType'), value: pick(type.label) },
    { icon: status.icon, label: t('mobile.apptFieldStatus'), value: pick(status.label) },
  ];

  const finish = (message: string) => {
    onClose();
    showToast({ tone: 'success', title: message });
  };
  const fail = () => showToast({ tone: 'danger', title: t('errors.actionFailed') });
  const openHref = (navigate: () => void) => {
    onClose();
    navigate();
  };

  return (
    <Sheet visible onClose={onClose} title={t('mobile.apptSheetTitle')} closeLabel={t('common.close')}>
      <View style={styles.head}>
        <Avatar name={appointment.name} initials={appointment.ini} size={avatarSize.lg} />
        <View style={styles.headText}>
          <ThemedText variant="title">{appointment.name}</ThemedText>
          <MetaText icon="clock" variant="label" color="textBody" iconColor="textSubtle">{`${appointment.time} · ${pick(type.label)}`}</MetaText>
        </View>
      </View>
      <View>
        {fields.map((field) => (
          <View key={field.label} accessible accessibilityLabel={`${field.label}: ${field.value}`} style={styles.fact}>
            <Icon name={field.icon} size={20} color="primary" />
            <ThemedText variant="label" weight="regular" color="textMuted" style={styles.factLabel}>
              {field.label}
            </ThemedText>
            <ThemedText weight="medium" style={styles.factValue}>
              {field.value}
            </ThemedText>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        {appointment.st === 'pending' ? (
          <View style={styles.grow}>
            <Button
              title={t('mobile.accept')}
              loading={updateStatus.isPending}
              disabled={busy}
              onPress={() =>
                updateStatus.mutate(
                  { id: appointment.id, status: 'confirmed' },
                  { onSuccess: () => finish(t('mobile.apptConfirmed')), onError: fail },
                )
              }
            />
          </View>
        ) : null}
        {appointment.st === 'confirmed' ? (
          <View style={styles.grow}>
            <Button
              title={t('mobile.startConsult')}
              loading={startConsult.isPending}
              disabled={busy}
              onPress={() =>
                startConsult.mutate(appointment.id, {
                  onSuccess: () => finish(t('mobile.consultStarted', { name: appointment.name })),
                  onError: fail,
                })
              }
            />
          </View>
        ) : null}
        {isActionable(appointment.st) ? (
          <View style={styles.grow}>
            <Button
              title={t('mobile.reschedule')}
              variant="secondary"
              loading={reschedule.isPending}
              disabled={busy}
              onPress={() =>
                reschedule.mutate(appointment.id, { onSuccess: () => finish(t('mobile.apptRescheduled')), onError: fail })
              }
            />
          </View>
        ) : null}
      </View>
      <Button
        title={t('mobile.openDetail')}
        variant="secondary"
        onPress={() => openHref(() => router.push({ pathname: '/appointment/[id]', params: { id: appointment.id } }))}
      />
      {patient ? (
        <Button
          title={t('mobile.openFile')}
          variant="secondary"
          onPress={() => openHref(() => router.push({ pathname: '/patient/[id]', params: { id: patient.id } }))}
        />
      ) : null}
      {appointment.st !== 'cancelled' ? (
        <Button
          title={t('mobile.writeRx')}
          variant="secondary"
          onPress={() =>
            openHref(() =>
              router.push(patient ? { pathname: '/prescriptions', params: { patientId: patient.id } } : '/prescriptions'),
            )
          }
        />
      ) : null}
      {isActionable(appointment.st) ? (
        <Button
          title={t('mobile.cancel')}
          variant="dangerSoft"
          disabled={busy}
          onPress={() =>
            updateStatus.mutate(
              { id: appointment.id, status: 'cancelled' },
              { onSuccess: () => finish(t('mobile.apptCancelled')), onError: fail },
            )
          }
        />
      ) : null}
    </Sheet>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { env } from '@/core/config/env';
import { ProviderDashboard } from '@/features/dashboard/components/ProviderDashboard';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { HomeSearch } from '@/features/dashboard/components/HomeSearch';
import { FluidGrid } from '@/components/FluidGrid';
import { ListRow } from '@/components/ListRow';
import { MiniBars } from '@/components/MiniBars';
import { ProgressBar } from '@/components/ProgressBar';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { StatCard } from '@/components/StatCard';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { AppointmentSheet } from '@/features/appointments/components/AppointmentSheet';
import { useAppointments, useStartConsultation } from '@/features/appointments/hooks';
import { APPOINTMENT_TYPE, appointmentsOnDay, nextAppointmentToday, TODAY_INDEX } from '@/features/appointments/model';
import type { Appointment } from '@/features/appointments/model';
import { useDashboardSummary } from '@/features/dashboard/hooks';
import { useInvitations } from '@/features/invitations/hooks';
import { usePatients } from '@/features/patients/hooks';
import { findPatientByName } from '@/features/patients/model';
import { AvailabilitySheet } from '@/features/schedule/components/AvailabilitySheet';
import { makeStyles, useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

const ATTENTION_TONE: Record<'error' | 'warning' | 'info', { bg: ColorRole; fg: ColorRole }> = {
  error: { bg: 'dangerSurface', fg: 'danger' },
  warning: { bg: 'warningSurface', fg: 'warning' },
  info: { bg: 'infoSurface', fg: 'primaryStrong' },
};

const useStyles = makeStyles((theme) => ({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  action: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
  count: { width: 36, height: 36, borderRadius: theme.radius.md, alignItems: 'center', justifyContent: 'center' },
  nextCard: { gap: theme.spacing.md },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  nextText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  when: { alignItems: 'flex-end', gap: theme.spacing.xs },
  strength: { gap: theme.spacing.md },
  strengthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  strengthTitle: { flex: 1, minWidth: 0 },
  bars: { marginTop: theme.spacing.sm },
}));

export default function DashboardScreen() {
  return env.authMode === 'live' ? <ProviderDashboard /> : <MockDashboardScreen />;
}

function MockDashboardScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { t, pick } = useLocale();
  const summary = useDashboardSummary();
  const appointments = useAppointments();
  const invitations = useInvitations();
  const patients = usePatients().data;
  const startConsult = useStartConsultation();
  const [sheetAppointment, setSheetAppointment] = useState<Appointment | null>(null);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);

  const today = appointmentsOnDay(appointments.data ?? [], TODAY_INDEX);
  const next = nextAppointmentToday(appointments.data ?? []);
  const nextPatient = next ? findPatientByName(patients, next.name) : undefined;
  const open = (target: string) => {
    const href = hrefForTarget(target);
    if (href) router.push(href);
  };

  return (
    <AppShellScreen
      title={t('mobile.dashTodaySchedule')}
      subtitle={summary.data ? pick(summary.data.dayLabel) : undefined}
      overlay={
        <>
          <AppointmentSheet appointment={sheetAppointment} onClose={() => setSheetAppointment(null)} />
          <AvailabilitySheet visible={availabilityOpen} initialKind="blocked" onClose={() => setAvailabilityOpen(false)} />
        </>
      }
    >
      <HomeSearch mock={{ patients: patients ?? [], appointments: appointments.data ?? [] }} />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title={t('mobile.blockCta')} variant="secondary" iconLeft="clockPlus" onPress={() => setAvailabilityOpen(true)} />
        </View>
        <View style={styles.action}>
          <Button title={t('mobile.dashOpenAgenda')} iconLeft="calendarWeek" onPress={() => router.navigate('/schedule')} />
        </View>
      </View>
      <QueryState query={summary}>
        {(data) => (
          <>
            <FluidGrid>
              {data.kpis.map((kpi, index) => (
                <StatCard
                  key={kpi.label[1]}
                  reveal={index}
                  icon={kpi.icon}
                  value={kpi.value}
                  label={pick(kpi.label)}
                  delta={kpi.delta}
                  deltaTone={kpi.up ? 'up' : 'down'}
                  tone={kpi.tone}
                />
              ))}
            </FluidGrid>
            <Card elevated reveal={4}>
              <SectionHeader title={t('mobile.attnHeading')} subtitle={t('mobile.attnSub')} />
              {data.attention.map((item, index) => {
                const tone = ATTENTION_TONE[item.tone];
                return (
                  <ListRow
                    key={item.id}
                    title={pick(item.title)}
                    subtitle={pick(item.desc)}
                    last={index === data.attention.length - 1}
                    showChevron
                    leading={
                      <View style={[styles.count, { backgroundColor: theme.colors[tone.bg] }]}>
                        <ThemedText weight="bold" color={tone.fg}>
                          {item.count}
                        </ThemedText>
                      </View>
                    }
                    onPress={() => open(item.target)}
                  />
                );
              })}
            </Card>
          </>
        )}
      </QueryState>
      {next ? (
        <Card elevated reveal={5} style={styles.nextCard}>
          <ThemedText variant="title" accessibilityRole="header">
            {t('mobile.schedNextAppt')}
          </ThemedText>
          <View style={styles.nextRow} accessible accessibilityLabel={`${next.name}, ${pick(next.act)} · ${next.time} · ${next.site}, ${t('mobile.inWaiting')}`}>
            <Avatar name={next.name} initials={next.ini} tone="muted" />
            <View style={styles.nextText}>
              <ThemedText weight="semibold" numberOfLines={2}>
                {next.name}
              </ThemedText>
              <ThemedText variant="caption" color="textMuted" numberOfLines={2}>
                {`${pick(next.act)} · ${next.time} · ${next.site}`}
              </ThemedText>
            </View>
            <Badge label={t('mobile.inWaiting')} tone="info" icon="seat" />
          </View>
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button
                title={t('mobile.dashNextCta')}
                loading={startConsult.isPending}
                onPress={() =>
                  startConsult.mutate(next.id, {
                    onSuccess: () => showToast({ tone: 'success', title: t('mobile.consultStarted', { name: next.name }) }),
                    onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
                  })
                }
              />
            </View>
            {nextPatient ? (
              <View style={styles.action}>
                <Button
                  title={t('mobile.openFile')}
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/patient/[id]', params: { id: nextPatient.id } })}
                />
              </View>
            ) : null}
          </View>
        </Card>
      ) : null}
      <Card elevated reveal={6}>
        <SectionHeader title={t('mobile.dashTodaySchedule')} actionLabel={t('mobile.seeAll')} onActionPress={() => router.navigate('/appointments')} />
        <QueryState query={appointments} skeleton={null}>
          {() =>
            today.map((appt, index) => (
              <ListRow
                key={appt.id}
                title={appt.name}
                subtitle={`${pick(appt.act)} · ${appt.site}`}
                last={index === today.length - 1}
                leading={<Avatar name={appt.name} initials={appt.ini} tone="muted" />}
                trailing={
                  <View style={styles.when}>
                    <ThemedText variant="label" weight="semibold" color="primary">
                      {appt.time}
                    </ThemedText>
                    <Badge
                      label={pick(APPOINTMENT_TYPE[appt.type].label)}
                      tone={APPOINTMENT_TYPE[appt.type].tone}
                      icon={APPOINTMENT_TYPE[appt.type].icon}
                    />
                  </View>
                }
                onPress={() => setSheetAppointment(appt)}
              />
            ))
          }
        </QueryState>
      </Card>
      {summary.data ? (
        <>
          <Card elevated reveal={6}>
            <SectionHeader title={t('mobile.dashWeekGlance')} />
            <MiniBars
              data={summary.data.weekBars.map((bar) => ({ label: pick(bar.label), value: bar.value }))}
              highlightIndex={TODAY_INDEX}
              style={styles.bars}
            />
          </Card>
          <Card elevated reveal={6} style={styles.strength}>
            <View style={styles.strengthHead}>
              <ThemedText variant="title" accessibilityRole="header" style={styles.strengthTitle}>
                {t('mobile.dashProfileStrength')}
              </ThemedText>
              <ThemedText weight="bold" color="primary">{`${summary.data.profileStrength}%`}</ThemedText>
            </View>
            <ProgressBar pct={summary.data.profileStrength} accessibilityLabel={t('mobile.dashProfileStrength')} />
            <ThemedText variant="caption" color="textMuted">
              {t('mobile.dashProfileHint')}
            </ThemedText>
            <Button title={t('mobile.dashCompleteProfile')} variant="secondary" size="compact" onPress={() => router.push('/profile')} />
          </Card>
        </>
      ) : null}
      <Card elevated reveal={6}>
        <SectionHeader title={t('mobile.dashPendingInvites')} actionLabel={t('mobile.dashReview')} onActionPress={() => router.push('/invitations')} />
        {(invitations.data?.incoming ?? []).map((invite, index, list) => (
          <ListRow
            key={invite.id}
            title={invite.center}
            subtitle={pick(invite.role)}
            last={index === list.length - 1}
            leading={<Avatar initials={invite.ini} tone="muted" />}
            showChevron
            onPress={() => router.push('/invitations')}
          />
        ))}
        {invitations.data && invitations.data.incoming.length === 0 ? (
          <ThemedText color="textMuted">{t('mobile.emptyInvites')}</ThemedText>
        ) : null}
      </Card>
    </AppShellScreen>
  );
}

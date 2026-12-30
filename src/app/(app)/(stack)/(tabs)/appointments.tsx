import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { env } from '@/core/config/env';
import { ProviderAgenda } from '@/features/appointments/components/ProviderAgenda';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { PressableScale } from '@/components/PressableScale';
import { EmptyState } from '@/components/EmptyState';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { SubTabs } from '@/components/SubTabs';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { AppointmentSheet } from '@/features/appointments/components/AppointmentSheet';
import { useAppointments } from '@/features/appointments/hooks';
import {
  APPOINTMENT_FILTERS,
  APPOINTMENT_STATUS,
  APPOINTMENT_TYPE,
  appointmentDayTime,
  appointmentsOnDay,
  countForFilter,
  filterAppointments,
} from '@/features/appointments/model';
import type { Appointment, AppointmentFilter } from '@/features/appointments/model';
import { DAYS_OF_WEEK, weekDates } from '@/features/schedule/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { avatarSize, makeStyles } from '@/theme';

type ViewKey = 'list' | 'week';

// Rows slide into place when a filter or search changes the list.
const ROW_LAYOUT = LinearTransition.springify().damping(20).reduceMotion(ReduceMotion.System);

const useStyles = makeStyles((theme) => ({
  chrome: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md, gap: theme.spacing.sm },
  filterScroll: { flexGrow: 0 },
  filters: { gap: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  row: { paddingVertical: theme.spacing.md, gap: theme.spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  pressed: { opacity: theme.opacity.pressed },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  rowBody: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  name: { flexShrink: 1 },
  time: { flexShrink: 0 },
  // Aligns the footer with the name column, past the avatar and its gap.
  rowFoot: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingLeft: avatarSize.md + theme.spacing.md,
  },
  site: { flexShrink: 1 },
  weekScroll: { gap: theme.spacing.sm },
  weekCol: { width: 128, gap: theme.spacing.sm },
  event: { padding: theme.spacing.sm, gap: theme.spacing.xs },
  eventPending: { borderColor: theme.colors.accent },
  eventCancelled: { opacity: theme.opacity.disabled },
}));

function AppointmentRow({ appointment, last, onPress }: { appointment: Appointment; last: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { pick } = useLocale();
  const status = APPOINTMENT_STATUS[appointment.st];
  const when = appointmentDayTime(appointment, (day) => pick(DAYS_OF_WEEK[day]?.short ?? ['', '']));
  return (
    <PressableScale
      scale="card"
      layout={ROW_LAYOUT}
      accessibilityRole="button"
      accessibilityLabel={`${appointment.name}, ${when}, ${pick(appointment.act)}, ${pick(status.label)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.rowHead}>
        <Avatar name={appointment.name} initials={appointment.ini} tone="muted" />
        <View style={styles.rowBody}>
          <View style={styles.nameRow}>
            <ThemedText weight="semibold" style={styles.name}>
              {appointment.name}
            </ThemedText>
            <MetaText icon="clock" variant="label" color="primary" style={styles.time}>
              {when}
            </MetaText>
          </View>
          <ThemedText variant="caption" color="textMuted">
            {pick(appointment.act)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.rowFoot}>
        <MetaText icon={APPOINTMENT_TYPE[appointment.type].icon} variant="body" iconColor="primary" color="textBody" style={styles.site}>
          {appointment.site}
        </MetaText>
        <Badge label={pick(status.label)} tone={status.tone} icon={status.icon} />
      </View>
    </PressableScale>
  );
}

function WeekColumn({ label, appointments, onOpen }: { label: string; appointments: Appointment[]; onOpen: (appt: Appointment) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.weekCol}>
      <ThemedText variant="label" color="textBody">
        {label}
      </ThemedText>
      {appointments.length === 0 ? (
        <ThemedText color="textSubtle">—</ThemedText>
      ) : (
        appointments.map((appt) => (
          <Card
            key={appt.id}
            onPress={() => onOpen(appt)}
            accessibilityLabel={`${appt.time} ${appt.name}`}
            style={[styles.event, appt.st === 'pending' && styles.eventPending, appt.st === 'cancelled' && styles.eventCancelled]}
          >
            <ThemedText variant="caption" weight="bold" color="primary">
              {appt.time}
            </ThemedText>
            <ThemedText variant="caption">
              {appt.name}
            </ThemedText>
          </Card>
        ))
      )}
    </View>
  );
}

export default function AppointmentsScreen() {
  return env.authMode === 'live' ? <ProviderAgenda /> : <MockAppointmentsScreen />;
}

function MockAppointmentsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const appointments = useAppointments();
  const [view, setView] = useState<ViewKey>('list');
  const [filter, setFilter] = useState<AppointmentFilter>('all');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [sheetAppointment, setSheetAppointment] = useState<Appointment | null>(null);

  const all = appointments.data ?? [];
  const week = weekDates(new Date());
  const rows = filterAppointments(all, { filter, query: debouncedQuery, reasonOf: (appt) => pick(appt.act) });

  return (
    <AppShellScreen
      title={t('mobile.titleAppts')}
      subtitle={appointments.data ? t('appointments.count', { count: rows.length }) : undefined}
      overlay={<AppointmentSheet appointment={sheetAppointment} onClose={() => setSheetAppointment(null)} />}
      chrome={
        <View style={styles.chrome}>
          <TextField
            accessibilityLabel={t('mobile.searchAppt')}
            placeholder={t('mobile.searchAppt')}
            value={query}
            onChangeText={setQuery}
            leftIcon="search"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
            {APPOINTMENT_FILTERS.map((key) => (
              <Chip
                key={key}
                label={key === 'all' ? t('mobile.subAll') : pick(APPOINTMENT_STATUS[key].label)}
                count={countForFilter(all, key)}
                active={filter === key}
                onPress={() => setFilter(key)}
              />
            ))}
          </ScrollView>
          <SubTabs
            tabs={[
              { key: 'list', label: t('mobile.subList') },
              { key: 'week', label: t('mobile.subWeek') },
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      }
    >
      <QueryState query={appointments} layout="agenda">
        {(data) =>
          view === 'list' ? (
            rows.length === 0 ? (
              <Card elevated>
                <EmptyState
                  icon="calendar"
                  title={debouncedQuery ? t('common.noResults') : t('mobile.emptyAppts')}
                />
              </Card>
            ) : (
              <Card elevated>
                {rows.map((appt, index) => (
                  <AppointmentRow key={appt.id} appointment={appt} last={index === rows.length - 1} onPress={() => setSheetAppointment(appt)} />
                ))}
              </Card>
            )
          ) : (
            <ScrollView testID="appointments-week-scroll" horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekScroll}>
              {DAYS_OF_WEEK.map((day, index) => (
                <WeekColumn key={day.key} label={`${pick(day.short)} ${week[index]?.getDate() ?? ''}`} appointments={appointmentsOnDay(data, index)} onOpen={setSheetAppointment} />
              ))}
            </ScrollView>
          )
        }
      </QueryState>
    </AppShellScreen>
  );
}

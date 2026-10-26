import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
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
  appointmentsOnDay,
  countForFilter,
  filterAppointments,
} from '@/features/appointments/model';
import type { Appointment, AppointmentFilter } from '@/features/appointments/model';
import { DAYS_OF_WEEK } from '@/features/schedule/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useIsTablet } from '@/hooks/useIsTablet';
import { makeStyles } from '@/theme';

type ViewKey = 'list' | 'week';

const useStyles = makeStyles((theme) => ({
  chrome: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md, gap: theme.spacing.xs },
  filterScroll: { flexGrow: 0 },
  filters: { gap: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  row: { paddingVertical: theme.spacing.md, gap: theme.spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  pressed: { opacity: theme.opacity.pressed },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  rowBody: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm },
  name: { flexShrink: 1 },
  rowFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, paddingLeft: 52 },
  site: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, flexShrink: 1 },
  weekScroll: { gap: theme.spacing.sm },
  weekRow: { flexDirection: 'row', gap: theme.spacing.sm },
  weekCol: { width: 128, gap: theme.spacing.sm },
  weekColFit: { flex: 1, minWidth: 0, gap: theme.spacing.sm },
  event: { padding: theme.spacing.sm, gap: 2 },
  eventPending: { borderColor: theme.colors.accent },
  eventCancelled: { opacity: theme.opacity.disabled },
}));

function AppointmentRow({ appointment, last, onPress }: { appointment: Appointment; last: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { pick } = useLocale();
  const status = APPOINTMENT_STATUS[appointment.st];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${appointment.name}, ${appointment.time}, ${pick(appointment.act)}, ${pick(status.label)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.rowHead}>
        <Avatar name={appointment.name} initials={appointment.ini} tone="muted" />
        <View style={styles.rowBody}>
          <View style={styles.nameRow}>
            <ThemedText weight="semibold" style={styles.name} numberOfLines={1}>
              {appointment.name}
            </ThemedText>
            <ThemedText variant="label" color="primary">
              {appointment.time}
            </ThemedText>
          </View>
          <ThemedText variant="caption" color="textMuted">
            {pick(appointment.act)}
          </ThemedText>
        </View>
      </View>
      <View style={styles.rowFoot}>
        <View style={styles.site}>
          <Icon name={APPOINTMENT_TYPE[appointment.type].icon} size={16} color="primary" />
          <ThemedText variant="caption" color="textBody" numberOfLines={1}>
            {appointment.site}
          </ThemedText>
        </View>
        <Badge label={pick(status.label)} tone={status.tone} />
      </View>
    </Pressable>
  );
}

function WeekColumn({ label, appointments, fit, onOpen }: { label: string; appointments: Appointment[]; fit: boolean; onOpen: (appt: Appointment) => void }) {
  const styles = useStyles();
  return (
    <View style={fit ? styles.weekColFit : styles.weekCol}>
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
            <ThemedText variant="caption" numberOfLines={1}>
              {appt.name}
            </ThemedText>
          </Card>
        ))
      )}
    </View>
  );
}

export default function AppointmentsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const isTablet = useIsTablet();
  const appointments = useAppointments();
  const [view, setView] = useState<ViewKey>('list');
  const [filter, setFilter] = useState<AppointmentFilter>('all');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [sheetAppointment, setSheetAppointment] = useState<Appointment | null>(null);

  const all = appointments.data ?? [];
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
      <QueryState query={appointments}>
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
          ) : isTablet ? (
            <View style={styles.weekRow}>
              {DAYS_OF_WEEK.map((day, index) => (
                <WeekColumn key={day.key} fit label={pick(day.short)} appointments={appointmentsOnDay(data, index)} onOpen={setSheetAppointment} />
              ))}
            </View>
          ) : (
            <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekScroll}>
              {DAYS_OF_WEEK.map((day, index) => (
                <WeekColumn key={day.key} fit={false} label={pick(day.short)} appointments={appointmentsOnDay(data, index)} onOpen={setSheetAppointment} />
              ))}
            </ScrollView>
          )
        }
      </QueryState>
    </AppShellScreen>
  );
}

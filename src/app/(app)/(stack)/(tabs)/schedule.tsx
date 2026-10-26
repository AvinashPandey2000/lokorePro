import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { FluidGrid } from '@/components/FluidGrid';
import { IconButton } from '@/components/IconButton';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { StatCard } from '@/components/StatCard';
import { SubTabs } from '@/components/SubTabs';
import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useAppointments } from '@/features/appointments/hooks';
import { nextAppointmentAtSite } from '@/features/appointments/model';
import { AvailabilitySheet } from '@/features/schedule/components/AvailabilitySheet';
import { useScheduleBlocks, useScheduleSites } from '@/features/schedule/hooks';
import {
  BLOCK_TONE,
  computeScheduleStats,
  DAYS_OF_WEEK,
  QUICK_ACTIONS,
  shiftWeeks,
  siteNameForKey,
  weekdayIndex,
} from '@/features/schedule/model';
import type { ScheduleBlock } from '@/features/schedule/model';
import { useIsTablet } from '@/hooks/useIsTablet';
import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts } from '@/utils/dateTime';
import { makeStyles } from '@/theme';

type ViewKey = 'day' | 'week' | 'month';

const YEARS_AHEAD = 5;

const useStyles = makeStyles((theme) => ({
  chrome: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, gap: theme.spacing.sm },
  weekNav: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm },
  date: { flex: 1, minWidth: 0 },
  weekScroll: { gap: theme.spacing.sm },
  weekRow: { flexDirection: 'row', gap: theme.spacing.sm },
  dayCol: { width: 150, gap: theme.spacing.sm },
  dayColFit: { flex: 1, minWidth: 0, gap: theme.spacing.sm },
  dayFull: { gap: theme.spacing.sm },
  eyebrow: { letterSpacing: 1 },
  next: { gap: theme.spacing.xs },
}));

function DayBlocks({ label, blocks, style }: { label: string; blocks: readonly ScheduleBlock[]; style: object }) {
  const { t, pick } = useLocale();
  return (
    <Card style={style}>
      <ThemedText variant="label" color="textBody">
        {label}
      </ThemedText>
      {blocks.length === 0 ? (
        <ThemedText variant="caption" color="textSubtle">
          {t('schedule.noSlots')}
        </ThemedText>
      ) : (
        blocks.map((block, index) => <Badge key={`${block.kind}-${index}`} label={pick(block.label)} tone={BLOCK_TONE[block.kind]} />)
      )}
    </Card>
  );
}

export default function ScheduleScreen() {
  const styles = useStyles();
  const { t, pick, lang } = useLocale();
  const isTablet = useIsTablet();
  const sites = useScheduleSites();
  const appointments = useAppointments();
  const [siteIndex, setSiteIndex] = useState(0);
  const [view, setView] = useState<ViewKey>('week');
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [availabilityOpen, setAvailabilityOpen] = useState(false);

  const site = sites.data?.[siteIndex];
  const blocksQuery = useScheduleBlocks(site?.key);
  const blocks = blocksQuery.data ?? [];
  const siteName = siteNameForKey(site?.key ?? '');
  const stats = computeScheduleStats(blocks, appointments.data ?? [], siteName);
  const next = nextAppointmentAtSite(appointments.data ?? [], siteName);
  const selectedDay = weekdayIndex(selectedDate);
  const dateLabel = selectedDate.toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <AppShellScreen
      title={t('mobile.titleSchedule')}
      subtitle={site?.label}
      overlay={<AvailabilitySheet visible={availabilityOpen} onClose={() => setAvailabilityOpen(false)} />}
      chrome={
        <View style={styles.chrome}>
          {sites.data ? (
            <SubTabs
              tabs={sites.data.map((item, index) => ({ key: String(index), label: item.label }))}
              value={String(siteIndex)}
              onChange={(key) => setSiteIndex(Number(key))}
            />
          ) : null}
          <View style={styles.weekNav}>
            <IconButton icon="chevronLeft" accessibilityLabel={t('mobile.schedPreviousWeek')} onPress={() => setSelectedDate((date) => shiftWeeks(date, -1))} />
            <View style={styles.date}>
              <DateField
                label={t('mobile.pickerDate')}
                placeholder={dateLabel}
                value={birthDateValue(calendarParts(selectedDate))}
                minimumDate={new Date(1900, 0, 1)}
                maximumDate={new Date(new Date().getFullYear() + YEARS_AHEAD, 11, 31)}
                onChange={(value) => {
                  const parts = calendarParts(value);
                  setSelectedDate(new Date(parts.year, parts.month - 1, parts.day));
                }}
              />
            </View>
            <IconButton icon="chevronRight" accessibilityLabel={t('mobile.schedFollowingWeek')} onPress={() => setSelectedDate((date) => shiftWeeks(date, 1))} />
          </View>
          <Button title={t('schedule.today')} variant="ghost" size="compact" fullWidth={false} onPress={() => setSelectedDate(new Date())} />
          <SubTabs
            tabs={[
              { key: 'day', label: t('mobile.subDay') },
              { key: 'week', label: t('mobile.subWeek') },
              { key: 'month', label: t('mobile.subMonth') },
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      }
    >
      <FluidGrid>
        <StatCard compact icon="clock" value={stats.availHrs} label={t('mobile.schedAvailHours')} tone="info" />
        <StatCard compact icon="calendar" value={stats.booked} label={t('mobile.schedBooked')} tone="brand" />
        <StatCard compact icon="plus" value={stats.openSlots} label={t('mobile.schedOpenSlots')} tone="info" />
        <StatCard compact icon="activity" value={`${stats.utilization}%`} label={t('mobile.schedUtilization')} tone="brand" />
      </FluidGrid>
      {next ? (
        <Card style={styles.next}>
          <ThemedText variant="caption" weight="bold" color="textSubtle" style={styles.eyebrow}>
            {t('mobile.schedNextAppt').toUpperCase()}
          </ThemedText>
          <ThemedText variant="title">{next.name}</ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {pick(next.act)} · {next.time} · Atlas — {next.site}
          </ThemedText>
        </Card>
      ) : null}
      <QueryState query={blocksQuery}>
        {(data) =>
          view === 'month' ? (
            <Card elevated>
              <SectionHeader title={t('mobile.schedMonthOverview')} />
              {DAYS_OF_WEEK.map((day, index) => {
                const count = (appointments.data ?? []).filter(
                  (appt) => appt.day === index && appt.site === siteName && appt.st !== 'cancelled',
                ).length;
                return <ListRow key={day.key} title={pick(day.label)} meta={t('schedule.apptCount', { count })} last={index === DAYS_OF_WEEK.length - 1} />;
              })}
            </Card>
          ) : view === 'day' ? (
            <DayBlocks label={pick(DAYS_OF_WEEK[selectedDay]?.label ?? ['', ''])} blocks={data[selectedDay] ?? []} style={styles.dayFull} />
          ) : isTablet ? (
            <View style={styles.weekRow}>
              {DAYS_OF_WEEK.map((day, index) => (
                <DayBlocks key={day.key} label={pick(day.short)} blocks={data[index] ?? []} style={styles.dayColFit} />
              ))}
            </View>
          ) : (
            <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekScroll}>
              {DAYS_OF_WEEK.map((day, index) => (
                <DayBlocks key={day.key} label={pick(day.label)} blocks={data[index] ?? []} style={styles.dayCol} />
              ))}
            </ScrollView>
          )
        }
      </QueryState>
      <Card elevated>
        <SectionHeader title={t('mobile.schedQuickActions')} />
        {QUICK_ACTIONS.map((action, index) => (
          <ListRow
            key={action.key}
            title={pick(action.label)}
            last={index === QUICK_ACTIONS.length - 1}
            showChevron
            leading={<IconTile icon={action.icon} />}
            onPress={() => setAvailabilityOpen(true)}
          />
        ))}
      </Card>
      <ThemedText variant="caption" color="textMuted">
        {t('schedule.delegationNote')}
      </ThemedText>
    </AppShellScreen>
  );
}

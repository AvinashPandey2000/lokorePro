import { useState } from 'react';
import { View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { badgeColors } from '@/components/Badge';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { FluidGrid } from '@/components/FluidGrid';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { MetaText } from '@/components/MetaText';
import { PressableScale } from '@/components/PressableScale';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { Segmented } from '@/components/Segmented';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { env } from '@/core/config/env';
import { useLocale } from '@/core/i18n/useLocale';
import { useAppointments } from '@/features/appointments/hooks';
import { AvailabilitySheet } from '@/features/schedule/components/AvailabilitySheet';
import { ProviderSchedule } from '@/features/schedule/components/ProviderSchedule';
import { useScheduleBlocks, useScheduleSites } from '@/features/schedule/hooks';
import {
  BLOCK_ICON,
  BLOCK_TONE,
  computeScheduleStats,
  DAYS_OF_WEEK,
  formatWeekRange,
  isSameWeek,
  QUICK_ACTIONS,
  shiftWeeks,
  siteNameForKey,
  weekDates,
  weekdayIndex,
} from '@/features/schedule/model';
import type { BlockKind, ScheduleBlock } from '@/features/schedule/model';
import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts } from '@/utils/dateTime';
import { makeStyles, useTheme } from '@/theme';

const YEARS_AHEAD = 5;

const useStyles = makeStyles((theme) => ({
  weekNav: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  navButton: { backgroundColor: theme.colors.card },
  weekLabel: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  pressed: { opacity: theme.opacity.pressed },
  weekText: { flexShrink: 1, textAlign: 'center' },
  statCard: { padding: theme.spacing.md },
  stat: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  statText: { flex: 1, minWidth: 0 },
  days: { paddingVertical: theme.spacing.xs },
  dayRow: { flexDirection: 'row', gap: theme.spacing.md, paddingVertical: theme.spacing.md },
  dayDivider: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  dateTile: {
    width: 44,
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    alignSelf: 'flex-start',
  },
  dateTileToday: { backgroundColor: theme.colors.primary },
  dayBody: { flex: 1, minWidth: 0, gap: theme.spacing.sm, justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.sm,
  },
}));

function BlockTag({ block }: { block: ScheduleBlock }) {
  const theme = useTheme();
  const styles = useStyles();
  const { pick } = useLocale();
  const colors = badgeColors[BLOCK_TONE[block.kind]];
  return (
    <View style={[styles.tag, { backgroundColor: theme.colors[colors.bg] }]}>
      <Icon name={BLOCK_ICON[block.kind]} size={14} color={colors.fg} />
      <ThemedText variant="caption" weight="semibold" color={colors.fg}>
        {pick(block.label)}
      </ThemedText>
    </View>
  );
}

function ScheduleStat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const styles = useStyles();
  return (
    <Card style={styles.statCard}>
      <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
        <IconTile icon={icon} tone="brand" size={36} />
        <View style={styles.statText}>
          <ThemedText variant="title" weight="bold">
            {value}
          </ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {label}
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

export default function ScheduleScreen() {
  return env.authMode === 'live' ? <ProviderSchedule /> : <MockScheduleScreen />;
}

function MockScheduleScreen() {
  const styles = useStyles();
  const { t, pick, lang } = useLocale();
  const sites = useScheduleSites();
  const appointments = useAppointments();
  const [siteIndex, setSiteIndex] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [sheetKind, setSheetKind] = useState<BlockKind | null>(null);

  const site = sites.data?.[siteIndex];
  const dates = weekDates(selectedDate);
  const blocksQuery = useScheduleBlocks(site?.key, dates);
  const blocks = blocksQuery.data ?? [];
  const siteName = siteNameForKey(site?.key ?? '');
  const now = new Date();
  // Bookings and "today" only belong to the current week.
  const currentWeek = isSameWeek(selectedDate, now);
  const weekAppointments = currentWeek ? (appointments.data ?? []) : [];
  const stats = computeScheduleStats(blocks, weekAppointments, siteName);
  const todayIndex = currentWeek ? weekdayIndex(now) : -1;
  const weekLabel = formatWeekRange(selectedDate, lang);

  const pickerBounds = { minimumDate: new Date(1900, 0, 1), maximumDate: new Date(now.getFullYear() + YEARS_AHEAD, 11, 31) };
  return (
    <AppShellScreen
      title={t('mobile.titleSchedule')}
      subtitle={site?.label}
      overlay={
        <AvailabilitySheet
          visible={sheetKind !== null}
          initialKind={sheetKind ?? 'avail'}
          initialSiteKey={site?.key}
          onClose={() => setSheetKind(null)}
        />
      }
    >
      <View style={styles.weekNav}>
        <IconButton
          icon="chevronLeft"
          accessibilityLabel={t('mobile.schedPreviousWeek')}
          disabled={shiftWeeks(selectedDate,-1) < pickerBounds.minimumDate}
          onPress={() => setSelectedDate((date) => shiftWeeks(date, -1))}
          style={styles.navButton}
        />
        <DateField
          label={t('mobile.pickerDate')}
          placeholder={weekLabel}
          value={birthDateValue(calendarParts(selectedDate))}
          minimumDate={pickerBounds.minimumDate}
          maximumDate={pickerBounds.maximumDate}
          onChange={value => setSelectedDate(new Date(value + 'T00:00:00'))}
          renderTrigger={(open, expanded) => (
            <PressableScale
              onPress={open}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${weekLabel}, ${t('mobile.pickerDate')}`}
              style={({ pressed }) => [styles.weekLabel, pressed && styles.pressed]}
            >
              <Icon name="calendarWeek" size={20} color="primary" />
              <ThemedText weight="semibold" style={styles.weekText}>
                {weekLabel}
              </ThemedText>
            </PressableScale>
          )}
        />
        <IconButton
          icon="chevronRight"
          accessibilityLabel={t('mobile.schedFollowingWeek')}
          disabled={shiftWeeks(selectedDate,1) > pickerBounds.maximumDate}
          onPress={() => setSelectedDate((date) => shiftWeeks(date, 1))}
          style={styles.navButton}
        />
        {!currentWeek ? (
          <TextLink label={t('schedule.today')} onPress={() => setSelectedDate(new Date())} />
        ) : null}
      </View>
      {sites.isPending ? <SkeletonList layout="field" /> : sites.data ? (
        <Segmented
          options={sites.data.map((item, index) => ({ key: String(index), label: item.label }))}
          value={String(siteIndex)}
          onChange={(key) => setSiteIndex(Number(key))}
          accessibilityLabel={t('mobile.schedSite')}
        />
      ) : null}
      {blocksQuery.isPending || (currentWeek && appointments.isPending) ? <SkeletonList layout="stats" /> : (
        <FluidGrid>
          <ScheduleStat icon="clock" value={`${stats.availHrs} h`} label={t('mobile.schedAvailHours')} />
          <ScheduleStat icon="calendar" value={String(stats.booked)} label={t('mobile.schedBooked')} />
          <ScheduleStat icon="plus" value={String(stats.openSlots)} label={t('mobile.schedOpenSlots')} />
          <ScheduleStat icon="chartLine" value={`${stats.utilization}%`} label={t('mobile.schedUtilization')} />
        </FluidGrid>
      )}
      <QueryState query={blocksQuery} layout="schedule">
        {(data) => (
          <View testID="schedule-day-list">
          <Card elevated style={styles.days}>
            {DAYS_OF_WEEK.map((day, index) => {
              const dayBlocks = data[index] ?? [];
              const isToday = index === todayIndex;
              const count = weekAppointments.filter(
                (appt) => appt.day === index && appt.site === siteName && appt.st !== 'cancelled',
              ).length;
              const date = dates[index]?.getDate() ?? '';
              return (
                <View
                  key={day.key}
                  testID={`schedule-day-${day.key}`}
                  style={[styles.dayRow, index > 0 && styles.dayDivider]}
                  accessible
                  accessibilityLabel={[
                    `${pick(day.label)} ${date}`,
                    dayBlocks.length ? dayBlocks.map((block) => pick(block.label)).join(', ') : t('schedule.noSlots'),
                    count ? t('schedule.apptCount', { count }) : '',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                >
                  <View style={[styles.dateTile, isToday && styles.dateTileToday]}>
                    <ThemedText variant="subtext" weight="semibold" color={isToday ? 'primaryText' : 'text'}>
                      {pick(day.short).toUpperCase()}
                    </ThemedText>
                    <ThemedText variant="title" weight="bold" color={isToday ? 'primaryText' : 'text'}>
                      {String(date)}
                    </ThemedText>
                  </View>
                  <View style={styles.dayBody}>
                    <View style={styles.tags}>
                      {dayBlocks.length === 0 ? (
                        <ThemedText variant="label" weight="regular" color="textSubtle">
                          {t('schedule.noSlots')}
                        </ThemedText>
                      ) : (
                        dayBlocks.map((block, blockIndex) => <BlockTag key={`${block.kind}-${blockIndex}`} block={block} />)
                      )}
                    </View>
                    {count ? (
                      <ThemedText variant="caption" color="textMuted">
                        {t('schedule.apptCount', { count })}
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Card>
          </View>
        )}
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
            onPress={() => setSheetKind(action.key)}
          />
        ))}
      </Card>
      <MetaText icon="info">{t('schedule.delegationNote')}</MetaText>
    </AppShellScreen>
  );
}

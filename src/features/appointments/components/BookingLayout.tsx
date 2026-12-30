import type { ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { HeaderBand } from '@/components/AppHeader';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { IconTile } from '@/components/IconTile';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { usePortalProfile } from '@/features/provider/portalHooks';
import { makeStyles } from '@/theme';
import { calendarParts } from '@/utils/dateTime';

import { adjacentDay, AgendaDay } from './AgendaDay';
import { today, useVisitStyles } from './VisitFacts';

export const useBookingStyles = makeStyles(theme => ({
  back: { borderRadius: theme.radius.pill, backgroundColor: theme.colors.primarySoft },
  list: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  content: { gap: theme.spacing.md, paddingBottom: theme.spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderColor: theme.colors.border,
  },
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  patientHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  patientToggle: { maxWidth: '55%', paddingHorizontal: theme.spacing.sm },
  context: { paddingBottom: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  badge: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    maxWidth: '100%',
  },
  footer: {
    backgroundColor: theme.colors.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
  confirm: { borderRadius: theme.radius.md },
  calendar: { padding: theme.spacing.sm, gap: theme.spacing.sm },
  strip: { flexDirection: 'row', gap: theme.spacing.xs },
  day: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
  },
  today: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
  chosen: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
}));

export function serviceIcon(name: string) {
  if (/\b(ecg|ekg)\b/i.test(name)) return 'activity';
  if (/cardio/i.test(name)) return 'heart';
  return 'stethoscope';
}

export function BookingHeader({
  title,
  center,
  back,
  disabled,
}: {
  title: string;
  center: string;
  back: () => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const styles = useVisitStyles();
  const s = useBookingStyles();
  return (
    <HeaderBand>
      <IconButton
        icon="chevronLeft"
        accessibilityLabel={t('common.back')}
        onPress={back}
        disabled={disabled}
        style={s.back}
        color="primaryStrong"
        variant="plain"
      />
      <IconTile icon="medicalHome" size={40} tone="info" />
      <View style={styles.flex}>
        <View style={styles.filterRow}>
          <Icon name="calendar" size={16} color="onBrand" />
          <ThemedText color="onBrand" variant="label" style={styles.flex}>
            {title}
          </ThemedText>
        </View>
        <ThemedText variant="h3" color="onBrand" numberOfLines={2} ellipsizeMode="tail">
          {center}
        </ThemedText>
      </View>
    </HeaderBand>
  );
}

export function ChoiceCard({
  title,
  detail,
  leading,
  onPress,
  selected,
}: {
  title: string;
  detail?: string;
  leading: ReactNode;
  onPress: () => void;
  selected: boolean;
}) {
  const styles = useVisitStyles();
  const s = useBookingStyles();
  return (
    <Card
      style={[s.row, selected && s.today]}
      reveal={false}
      onPress={onPress}
      accessibilityLabel={[title, detail].filter(Boolean).join(', ')}
    >
      {leading}
      <View style={styles.flex}>
        <ThemedText variant="title">{title}</ThemedText>
        {detail ? <ThemedText color="textMuted">{detail}</ThemedText> : null}
      </View>
      <Icon name={selected ? 'checkCircle' : 'chevronRight'} color="primaryStrong" />
    </Card>
  );
}

export function BookingDays({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const s = useBookingStyles();
  const { pick } = useLocale();
  const { width, fontScale } = useWindowDimensions();
  const count = width / Math.max(1, fontScale) < 350 ? 3 : 5;
  const current = today();
  const locale = pick(['fr-FR', 'en-GB']);
  let start = date;
  for (let i = 0; i < Math.floor(count / 2) && start > current; i++) start = adjacentDay(start, -1);
  const days = [start];
  for (let i = 1; i < count; i++) {
    const next = adjacentDay(start, 1);
    if (next === start) break;
    days.push(next);
    start = next;
  }
  return (
    <Card reveal={false} style={s.calendar}>
      <AgendaDay future date={date} onChange={onChange} embedded />
      <View style={s.strip}>
        {days.map(value => {
          const { year, month, day } = calendarParts(value);
          const d = new Date(year, month - 1, day);
          const active = value === date;
          const tone = active ? 'primaryText' : 'textBody';
          return (
            <PressableScale
              key={value}
              accessibilityRole="button"
              accessibilityLabel={d.toLocaleDateString(locale, { dateStyle: 'full' })}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(value)}
              style={({ pressed }) => [
                s.day,
                value === current && s.today,
                active && s.chosen,
                pressed && s.pressed,
              ]}
            >
              <ThemedText variant="label" color={tone}>
                {d.toLocaleDateString(locale, { weekday: 'short' })}
              </ThemedText>
              <ThemedText variant="h2" color={active ? 'primaryText' : 'text'}>
                {day}
              </ThemedText>
              <ThemedText variant="label" color={tone}>
                {d.toLocaleDateString(locale, { month: 'short' })}
              </ThemedText>
            </PressableScale>
          );
        })}
      </View>
    </Card>
  );
}

export function BookingSummary({
  service,
  mode,
  date,
  time,
  patient,
  name,
  disabled,
  change,
}: {
  service: string;
  mode: string;
  date: string;
  time: string;
  patient: string;
  name?: string;
  disabled: boolean;
  change: () => void;
}) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  const s = useBookingStyles();
  const profile = usePortalProfile();
  const { year, month, day } = calendarParts(date);
  const dateLabel = new Date(year, month - 1, day).toLocaleDateString(pick(['fr-FR', 'en-GB']), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return (
    <Card style={styles.compact} reveal={false}>
      <View style={styles.identity}>
        <IconTile icon={serviceIcon(service)} size={40} />
        <View style={styles.flex}>
          <ThemedText color="textMuted" variant="label">
            Service
          </ThemedText>
          <View style={s.wrap}>
            <ThemedText variant="title">{service}</ThemedText>
            <ThemedText color="primaryStrong" variant="label" style={s.badge}>
              {mode}
            </ThemedText>
          </View>
        </View>
      </View>
      <View style={[styles.identity, styles.divider]}>
        <IconTile icon="calendar" size={40} />
        <View style={[styles.flex, s.wrap]}>
          <View>
            <ThemedText variant="title">{dateLabel}</ThemedText>
            <ThemedText weight="semibold" color="primaryStrong">
              {time}
            </ThemedText>
          </View>
          <Button
            size="compact"
            variant="secondary"
            fullWidth={false}
            disabled={disabled}
            iconLeft="edit"
            title={pick(['Modifier', 'Change'])}
            onPress={change}
          />
        </View>
      </View>
      <View style={[styles.identity, styles.divider]}>
        <Avatar name={name} size={40} tone="muted" />
        <View style={styles.flex}>
          <ThemedText color="textMuted" variant="label">
            Patient
          </ThemedText>
          <ThemedText variant="title">{patient}</ThemedText>
        </View>
      </View>
      <View style={[styles.identity, styles.divider]}>
        <IconTile icon="doctor" size={40} />
        <View style={styles.flex}>
          <ThemedText color="textMuted" variant="label">
            {pick(['Praticien', 'Practitioner'])}
          </ThemedText>
          {profile.isPending ? <SkeletonList layout="line" /> : (
            <ThemedText variant="title">{profile.data?.name ?? pick(['Vous', 'You'])}</ThemedText>
          )}
        </View>
      </View>
    </Card>
  );
}

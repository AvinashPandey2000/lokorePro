import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { MetaText } from '@/components/MetaText';
import { ThemedText } from '@/components/ThemedText';
import type { LocalePair } from '@/core/i18n';
import { useLocale } from '@/core/i18n/useLocale';
import { avatarSize, iconSize, makeStyles } from '@/theme';
import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts, slotLabel } from '@/utils/dateTime';

import type { Mode, Status, Visit } from '../api/providerService';
import { APPOINTMENT_STATUS } from '../model';

export { slotLabel };

export const today = (now = new Date()) => birthDateValue(calendarParts(now));
export const modes: Record<Mode, LocalePair> = {
  f2f: ['En présentiel', 'In person'],
  tel: ['Téléconsultation', 'Teleconsultation'],
  dom: ['À domicile', 'Home visit'],
};
export const paymentTimings: Record<'pre' | 'post' | 'none', LocalePair> = {
  none: ['Non défini', 'Not set'],
  pre: ['Avant la consultation', 'Before consultation'],
  post: ['Après la consultation', 'After consultation'],
};
export const statuses: Record<Status, typeof APPOINTMENT_STATUS.pending> = {
  pending: APPOINTMENT_STATUS.pending,
  to_approve: { ...APPOINTMENT_STATUS.pending, icon: 'clockCheck', label: ['À approuver', 'Needs approval'] },
  confirmed: APPOINTMENT_STATUS.confirmed,
  cancelled: APPOINTMENT_STATUS.cancelled,
  completed: APPOINTMENT_STATUS.done,
  no_show: { label: ['Absent', 'No-show'], tone: 'neutral', icon: 'noShow' },
  rescheduled: { label: ['Reporté', 'Rescheduled'], tone: 'info', icon: 'calendar' },
};
export const useVisitStyles = makeStyles(theme => ({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  flex: { flex: 1, minWidth: 0 },
  group: { gap: theme.spacing.lg },
  empty: { paddingVertical: theme.spacing.lg, paddingHorizontal: theme.spacing.lg },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  overview: { overflow: 'hidden' },
  patient: { backgroundColor: theme.colors.brandDeep, padding: theme.spacing.lg, gap: theme.spacing.lg },
  situation: { padding: theme.spacing.lg, gap: theme.spacing.md },
  controls: { gap: theme.spacing.md },
  agenda: { paddingTop: theme.spacing.sm, gap: theme.spacing.sm },
  refreshing: { width: theme.control.iconButton, height: theme.control.iconButton },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  filter: { width: '46%', maxWidth: 200 },
  visitCard: { padding: theme.spacing.md, gap: theme.spacing.sm },
  visitInfo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.xs },
  dateStrip: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.sm,
  },
  bounded: { maxWidth: '100%' },
  divider: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle, paddingTop: theme.spacing.md },
  form: { width: '100%', maxWidth: 600, alignSelf: 'center', gap: theme.spacing.lg },
  compact: { gap: theme.spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  timeCard: { padding: theme.spacing.md },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  timeBody: { gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  slotBadge: {backgroundColor:theme.colors.primarySoft,borderRadius:theme.radius.pill,paddingHorizontal:theme.spacing.sm,paddingVertical:theme.spacing.xs},
  moreTimes: {alignSelf:'center'},
  bookingSlot: { flexBasis: '22%', paddingHorizontal: theme.spacing.xs },
  bookingTime: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.infoBorder },
  timeSlot: { flexBasis: '31%', paddingHorizontal: theme.spacing.xs },
  timeWide: { flexBasis: '47%', paddingHorizontal: theme.spacing.xs },
  option: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    minHeight: theme.control.iconButton,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
  },
  selectedOption: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  slot: { minHeight: theme.control.iconButton },
}));
export function VisitDate({
  date,
  onChange,
  future = false,
}: {
  date: string;
  onChange: (value: string) => void;
  future?: boolean;
}) {
  const { pick } = useLocale();
  const now = new Date();
  return (
    <DateField
      label={pick(['Date du rendez-vous', 'Appointment date'])}
      value={date}
      onChange={onChange}
      placeholder={pick(['JJ/MM/AAAA', 'DD/MM/YYYY'])}
      minimumDate={future ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : undefined}
      maximumDate={new Date(9999, 11, 31)}
    />
  );
}
export function VisitFacts({
  visit,
  onPress,
  centerName,
}: {
  visit: Visit;
  onPress?: () => void;
  centerName?: string;
}) {
  const styles = useVisitStyles();
  const { pick } = useLocale();
  const status = statuses[visit.status];
  const name =
    visit.familyMemberName ??
    (visit.familyMemberId ? pick(['Membre de la famille', 'Family member']) : visit.patientName);
  const { year, month, day } = calendarParts(visit.appointmentDate);
  const calendarDate = new Date(year, month - 1, day);
  const locale = pick(['fr-FR', 'en-GB']);
  const service = [visit.serviceName, pick(modes[visit.consultationMode])].filter(Boolean).join(' · ');
  const date = calendarDate.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  if (centerName) {
    return (
      <Card elevated padded={false} style={styles.overview}>
        <View style={styles.patient}>
          <View style={styles.identity}>
            <Avatar name={name} size={avatarSize.lg} />
            <View style={styles.flex}>
              <ThemedText accessibilityRole="header" variant="h2" color="onBrand">
                {name}
              </ThemedText>
              <ThemedText color="onBrandMuted">{service}</ThemedText>
            </View>
          </View>
          <View style={styles.head}>
            <Badge label={pick(status.label)} tone={status.tone} icon={status.icon} />
            {visit.reference ? (
              <MetaText icon="idCard" color="onBrandMuted" variant="label">
                {visit.reference}
              </MetaText>
            ) : null}
          </View>
        </View>
        <View style={styles.situation}>
          <View style={styles.head}>
            <View style={styles.wrap}>
              <Icon name="clock" color="primaryStrong" />
              <ThemedText variant="h2" color="primaryStrong">
                {slotLabel(visit.startTime)}
              </ThemedText>
              <ThemedText color="textMuted" variant="label">
                {visit.durationMinutes + ' min'}
              </ThemedText>
            </View>
            <MetaText icon="calendar" variant="label" color="textBody">
              {date}
            </MetaText>
          </View>
          <View style={styles.divider}>
            <MetaText icon="medicalHome" variant="label" color="textBody">
              {centerName}
            </MetaText>
          </View>
        </View>
      </Card>
    );
  }
  const dateTime = date.replace(',', '') + ' · ' + visit.startTime;
  const duration = visit.durationMinutes + ' min';
  return (
    <Card
      elevated
      style={styles.visitCard}
      onPress={onPress}
      accessibilityLabel={onPress ? [name, dateTime, duration, pick(status.label), service].join(', ') : undefined}
    >
      <View style={styles.identity}>
        <Avatar name={name} size={onPress ? avatarSize.md : avatarSize.lg} tone="muted" />
        <View style={styles.flex}>
          <ThemedText variant="title">{name}</ThemedText>
          <View style={styles.visitInfo}>
            <ThemedText variant="subtext" color="textMuted" style={styles.bounded}>
              {service}
            </ThemedText>
            <Badge label={pick(status.label)} tone={status.tone} icon={status.icon} />
          </View>
        </View>
        {onPress ? <Icon name="chevronRight" color="primaryStrong" size={iconSize.md} /> : null}
      </View>
      <View style={[styles.head, styles.dateStrip]}>
        <MetaText icon="calendar" variant="label" color="primaryStrong" style={styles.bounded}>
          {dateTime}
        </MetaText>
        <MetaText icon="clock" color="textBody" iconColor="primaryStrong">{duration}</MetaText>
      </View>
    </Card>
  );
}

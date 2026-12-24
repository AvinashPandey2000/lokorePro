import type { IconName } from '@/components/Icon';
import type { BadgeTone } from '@/components/Badge';
import type { LocalePair } from '@/core/i18n';
import type { ApptStatus, ApptType, MockAppt } from '@/data/mock/loktore';

// Appointment domain types and pure helpers. Status/type presentation lives here
// (not in screens) so every list, sheet and detail view agrees on it.

export type Appointment = MockAppt;
export type AppointmentStatus = ApptStatus;
export type AppointmentType = ApptType;

// Confirmed and completed share the blue family in this market (no green), so
// each status also carries its own icon.
export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: LocalePair; tone: BadgeTone; icon: IconName }> = {
  pending: { label: ['À confirmer', 'Pending'], tone: 'warning', icon: 'clock' },
  confirmed: { label: ['Confirmé', 'Confirmed'], tone: 'success', icon: 'checkCircle' },
  done: { label: ['Réalisé', 'Completed'], tone: 'neutral', icon: 'checkAll' },
  cancelled: { label: ['Annulé', 'Cancelled'], tone: 'danger', icon: 'closeCircle' },
};

export const APPOINTMENT_TYPE: Record<AppointmentType, { label: LocalePair; tone: BadgeTone; icon: IconName }> = {
  inperson: { label: ['En présentiel', 'In-person'], tone: 'info', icon: 'mapPin' },
  tele: { label: ['Vidéo', 'Video'], tone: 'brand', icon: 'video' },
  home: { label: ['À domicile', 'Home'], tone: 'warning', icon: 'home' },
};

export type AppointmentFilter = 'all' | AppointmentStatus;

export const APPOINTMENT_FILTERS: readonly AppointmentFilter[] = ['all', 'pending', 'confirmed', 'done', 'cancelled'];

/** Day index used by the week views: 0 = Monday … 6 = Sunday. */
export const TODAY_INDEX = 0;

export const isActionable = (status: AppointmentStatus): boolean => status === 'pending' || status === 'confirmed';

export const filterAppointments = (
  appointments: readonly Appointment[],
  { filter, query, reasonOf }: { filter: AppointmentFilter; query: string; reasonOf: (appt: Appointment) => string },
): Appointment[] => {
  const q = query.trim().toLowerCase();
  return appointments.filter((appt) => {
    const matchesFilter = filter === 'all' || appt.st === filter;
    const matchesQuery = !q || appt.name.toLowerCase().includes(q) || reasonOf(appt).toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });
};

export const countForFilter = (appointments: readonly Appointment[], filter: AppointmentFilter): number =>
  filter === 'all' ? appointments.length : appointments.filter((appt) => appt.st === filter).length;

export const appointmentsOnDay = (appointments: readonly Appointment[], day: number): Appointment[] =>
  appointments.filter((appt) => appt.day === day);

/** First confirmed or pending appointment of the day, in list order. */
export const nextAppointmentToday = (appointments: readonly Appointment[]): Appointment | undefined =>
  appointmentsOnDay(appointments, TODAY_INDEX).find((appt) => isActionable(appt.st));

/** Earliest non-cancelled appointment at a site across the week. */
export const nextAppointmentAtSite = (appointments: readonly Appointment[], site: string): Appointment | undefined =>
  appointments
    .filter((appt) => appt.site === site && appt.st !== 'cancelled')
    .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time))[0];

// The mock week runs Monday 3 – Sunday 9 August 2026 (see DAY_DATE).
const WEEK_FIRST_DATE = 3;
const WEEKDAY_SHORT: readonly LocalePair[] = [
  ['Lun', 'Mon'],
  ['Mar', 'Tue'],
  ['Mer', 'Wed'],
  ['Jeu', 'Thu'],
  ['Ven', 'Fri'],
  ['Sam', 'Sat'],
  ['Dim', 'Sun'],
];

/** "Mon 3 Aug" / "Lun 3 août" for a week-view day index (0 = Monday). */
export const appointmentDayLabel = (day: number): LocalePair => {
  const [fr, en] = WEEKDAY_SHORT[day] ?? WEEKDAY_SHORT[0] ?? ['', ''];
  const date = WEEK_FIRST_DATE + day;
  return [`${fr} ${date} août`, `${en} ${date} Aug`];
};

/** Time as listed: bare for today, prefixed with the short weekday otherwise ("Tue 11:15"). */
export const appointmentDayTime = (appt: Pick<Appointment, 'day' | 'time'>, shortDay: (day: number) => string): string =>
  appt.day === TODAY_INDEX ? appt.time : `${shortDay(appt.day)} ${appt.time}`;

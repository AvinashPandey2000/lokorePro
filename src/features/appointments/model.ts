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
  confirmed: { label: ['Confirmé', 'Confirmed'], tone: 'success', icon: 'calendarCheck' },
  done: { label: ['Réalisé', 'Completed'], tone: 'info', icon: 'checkCircle' },
  cancelled: { label: ['Annulé', 'Cancelled'], tone: 'danger', icon: 'close' },
};

export const APPOINTMENT_TYPE: Record<AppointmentType, { label: LocalePair; tone: BadgeTone; icon: IconName }> = {
  inperson: { label: ['En présentiel', 'In-person'], tone: 'info', icon: 'building' },
  tele: { label: ['Vidéo', 'Video'], tone: 'brand', icon: 'video' },
  home: { label: ['À domicile', 'Home'], tone: 'warning', icon: 'mapPin' },
};

export type AppointmentFilter = 'all' | Extract<AppointmentStatus, 'confirmed' | 'pending' | 'cancelled'>;

export const APPOINTMENT_FILTERS: readonly AppointmentFilter[] = ['all', 'confirmed', 'pending', 'cancelled'];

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

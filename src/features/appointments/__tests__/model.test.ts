import { APPTS } from '@/data/mock/loktore';

import {
  APPOINTMENT_FILTERS,
  appointmentDayTime,
  appointmentsOnDay,
  countForFilter,
  filterAppointments,
  isActionable,
  nextAppointmentAtSite,
  nextAppointmentToday,
} from '../model';

const english = (appt: (typeof APPTS)[number]) => appt.act[1];

describe('appointment model', () => {
  it('filters by status and by patient or reason, case-insensitively', () => {
    expect(filterAppointments(APPTS, { filter: 'pending', query: '', reasonOf: english }).map((a) => a.id)).toEqual(['a3', 'a7']);
    expect(filterAppointments(APPTS, { filter: 'all', query: 'ECG', reasonOf: english }).map((a) => a.id)).toEqual(['a2']);
    expect(filterAppointments(APPTS, { filter: 'all', query: 'yasmine', reasonOf: english }).map((a) => a.id)).toEqual(['a1']);
    expect(filterAppointments(APPTS, { filter: 'cancelled', query: 'nobody', reasonOf: english })).toEqual([]);
  });

  it('counts per filter, including completed visits', () => {
    expect(APPOINTMENT_FILTERS).toEqual(['all', 'pending', 'confirmed', 'done', 'cancelled']);
    expect(countForFilter(APPTS, 'all')).toBe(APPTS.length);
    expect(countForFilter(APPTS, 'confirmed')).toBe(5);
    expect(countForFilter(APPTS, 'done')).toBe(0);
  });

  it('prefixes the weekday on times outside today', () => {
    const shortDay = (day: number) => ['Mon', 'Tue', 'Wed'][day] ?? '';
    expect(appointmentDayTime({ day: 0, time: '08:30' }, shortDay)).toBe('08:30');
    expect(appointmentDayTime({ day: 1, time: '11:15' }, shortDay)).toBe('Tue 11:15');
  });

  it('finds the next actionable appointment of the day and at a site', () => {
    expect(appointmentsOnDay(APPTS, 0)).toHaveLength(3);
    expect(nextAppointmentToday(APPTS)?.id).toBe('a1');
    expect(nextAppointmentAtSite(APPTS, 'Marcory')?.id).toBe('a4');
    expect(nextAppointmentAtSite([], 'Marcory')).toBeUndefined();
  });

  it('only pending and confirmed appointments take actions', () => {
    expect(isActionable('pending')).toBe(true);
    expect(isActionable('confirmed')).toBe(true);
    expect(isActionable('done')).toBe(false);
    expect(isActionable('cancelled')).toBe(false);
  });
});

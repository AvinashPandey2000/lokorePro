import { APPTS, SCHEDULE_BLOCKS } from '@/data/mock/loktore';

import {
  computeScheduleStats,
  formatWeekRange,
  isSameWeek,
  rangeHours,
  shiftWeeks,
  siteNameForKey,
  startOfWeek,
  titleForKind,
  weekDates,
  weekdayIndex,
} from '../model';

describe('schedule model', () => {
  it('parses hour ranges and ignores labels without times', () => {
    expect(rangeHours('09:00–13:00')).toBe(4);
    expect(rangeHours('09:30-10:00')).toBe(0.5);
    expect(rangeHours('Formation')).toBe(0);
  });

  it('matches the web portal summary maths for a site', () => {
    const stats = computeScheduleStats(SCHEDULE_BLOCKS.cocody ?? [], APPTS, 'Cocody');
    // 8 + 7 + 3 + 8 + 4 available hours; 5 non-cancelled bookings of 60 half-hour slots.
    expect(stats).toEqual({ availHrs: 30, booked: 5, openSlots: 55, utilization: 8 });
  });

  it('handles an empty schedule without dividing by zero', () => {
    expect(computeScheduleStats([], [], 'Cocody')).toEqual({ availHrs: 0, booked: 0, openSlots: 0, utilization: 0 });
  });

  it('works in Monday-based weeks', () => {
    expect(weekdayIndex(new Date(2026, 7, 3))).toBe(0); // Monday
    expect(weekdayIndex(new Date(2026, 7, 9))).toBe(6); // Sunday
    expect(shiftWeeks(new Date(2026, 7, 3), -1).getDate()).toBe(27);
    expect(siteNameForKey('marcory')).toBe('Marcory');
    expect(siteNameForKey('cocody')).toBe('Cocody');
  });

  it('builds the Monday-to-Sunday week of any date', () => {
    expect(startOfWeek(new Date(2026, 7, 6)).getDate()).toBe(3);
    expect(weekDates(new Date(2026, 7, 9)).map((d) => d.getDate())).toEqual([3, 4, 5, 6, 7, 8, 9]);
    // Crosses a month boundary.
    expect(weekDates(new Date(2026, 8, 1)).map((d) => d.getDate())).toEqual([31, 1, 2, 3, 4, 5, 6]);
    expect(isSameWeek(new Date(2026, 7, 3), new Date(2026, 7, 9))).toBe(true);
    expect(isSameWeek(new Date(2026, 7, 9), new Date(2026, 7, 10))).toBe(false);
    expect(formatWeekRange(new Date(2026, 7, 5), 'en-GB')).toBe('3 Aug – 9 Aug 2026');
  });

  it('titles the availability sheet by kind', () => {
    expect(titleForKind('avail')[1]).toBe('Add availability');
    expect(titleForKind('break')[1]).toBe('Schedule a break');
    expect(titleForKind('blocked')[1]).toBe('Block time off');
  });
});

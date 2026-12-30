import { birthDateLabel, birthDateValue, clampBirthDate, daysInMonth, initialBirthDate, shortBirthDate } from '../dateOfBirth';
import { calendarParts, clampCalendarDate, validTimeRange } from '../dateTime';

describe('date of birth', () => {
  const today = new Date(2026, 7, 3);

  it('formats booking birth dates in the selected language and skips invalid values', () => {
    expect(shortBirthDate('1983-12-03', 'en')).toBe('3 Dec 1983');
    expect(shortBirthDate('2000-02-29', 'fr')).toBe('29 févr. 2000');
    for (const value of [undefined, '', 'invalid', '2001-02-29', '9999-01-01']) {
      expect(shortBirthDate(value, 'en')).toBeUndefined();
    }
  });

  it('clamps impossible dates into range', () => {
    expect(clampBirthDate({ year: 1800, month: 13, day: 40 }, today)).toEqual({ year: 1900, month: 12, day: 31 });
    expect(clampBirthDate({ year: 2030, month: 12, day: 31 }, today)).toEqual({ year: 2026, month: 8, day: 3 });
  });

  it('formats without touching UTC', () => {
    expect(birthDateValue({ year: 1990, month: 2, day: 9 })).toBe('1990-02-09');
    expect(birthDateLabel('1990-02-09')).toBe('09/02/1990');
    expect(birthDateLabel('')).toBe('');
  });

  it('opens 18 years back when empty', () => {
    expect(initialBirthDate('', today)).toEqual({ year: 2008, month: 8, day: 3 });
  });

  it('knows month lengths, including leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
  });
});

describe('calendar dates and times', () => {
  it('reads calendar parts from strings and dates', () => {
    expect(calendarParts('2026-08-03')).toEqual({ year: 2026, month: 8, day: 3 });
    expect(calendarParts(new Date(2026, 7, 3))).toEqual({ year: 2026, month: 8, day: 3 });
  });

  it('clamps to the allowed window', () => {
    const min = new Date(2026, 0, 1);
    const max = new Date(2026, 11, 31);
    expect(clampCalendarDate({ year: 2025, month: 5, day: 5 }, min, max)).toEqual({ year: 2026, month: 5, day: 5 });
    expect(clampCalendarDate({ year: 2026, month: 2, day: 31 }, min, max)).toEqual({ year: 2026, month: 2, day: 28 });
  });

  it('validates 24h ranges', () => {
    expect(validTimeRange('09:00', '13:00')).toBe(true);
    expect(validTimeRange('13:00', '09:00')).toBe(false);
    expect(validTimeRange('9:00', '13:00')).toBe(false);
    expect(validTimeRange('09:00', '24:00')).toBe(false);
  });
});

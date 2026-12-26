import { daysInMonth } from './dateOfBirth';
import type { DateParts } from './dateOfBirth';

/** Calendar-only values never pass through UTC parsing. */
export const calendarParts = (value: string | Date): DateParts => {
  if (value instanceof Date)
    return {
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate(),
    };
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
  return { year, month, day };
};
export const clampCalendarDate = (
  parts: DateParts,
  minimum: Date,
  maximum: Date,
): DateParts => {
  const year = Math.max(
    minimum.getFullYear(),
    Math.min(maximum.getFullYear(), parts.year),
  );
  const month = Math.max(1, Math.min(12, parts.month));
  const day = Math.max(1, Math.min(daysInMonth(year, month), parts.day));
  const date = new Date(year, month - 1, day);
  const min = new Date(
    minimum.getFullYear(),
    minimum.getMonth(),
    minimum.getDate(),
  );
  const max = new Date(
    maximum.getFullYear(),
    maximum.getMonth(),
    maximum.getDate(),
  );
  return calendarParts(date < min ? min : date > max ? max : date);
};
export const validTimeRange = (start: string, end: string): boolean => {
  const valid = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  return valid.test(start) && valid.test(end) && end > start;
};

// Display only. Selection and API payloads keep the center's original HH:mm value.
export function slotLabel(time: string) {
  const hour = Number(time.slice(0, 2));
  return (hour % 12 || 12) + time.slice(2, 5) + (hour < 12 ? ' AM' : ' PM');
}

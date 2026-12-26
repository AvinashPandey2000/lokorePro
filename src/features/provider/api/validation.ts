import { AppError } from '@/core/api/appError';

export { uuid } from '@/utils/uuid';
export const invalid = (): never => {
  throw new AppError({ kind: 'unknown', message: 'Invalid provider response' });
};
export const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : invalid());
export const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : invalid();

/** Some collections are documented as arrays but arrive as `{ items }`. */
export const collection = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : list(record(value).items);

/** Date columns arrive as `2026-01-05T00:00:00.000Z`. Keep the calendar date. */
export const calendarDate = (value: unknown): string => {
  const date = text(value) ? value.slice(0, 10) : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : invalid();
};

/** Postgres numerics arrive as strings. */
export const amount = (value: unknown): number | null => {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number) && number >= 0 ? number : null;
};

export const optionalText = (value: unknown): string =>
  value == null ? '' : typeof value === 'string' ? value : invalid();

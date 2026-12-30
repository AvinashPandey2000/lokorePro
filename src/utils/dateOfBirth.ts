/** Local calendar dates: never round-trip a birth date through UTC. */
export type DateParts = { year: number; month: number; day: number };
export const FIRST_BIRTH_YEAR = 1900;
export const daysInMonth = (year: number, month: number): number =>
  new Date(year, month, 0).getDate();

export const clampBirthDate = (parts: DateParts, today: Date): DateParts => {
  const year = Math.min(
    today.getFullYear(),
    Math.max(FIRST_BIRTH_YEAR, parts.year),
  );
  const lastMonth = year === today.getFullYear() ? today.getMonth() + 1 : 12;
  const month = Math.min(lastMonth, Math.max(1, parts.month));
  const lastDay =
    year === today.getFullYear() && month === today.getMonth() + 1
      ? today.getDate()
      : daysInMonth(year, month);
  return { year, month, day: Math.min(lastDay, Math.max(1, parts.day)) };
};

export const birthDateValue = ({ year, month, day }: DateParts): string =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
export const birthDateLabel = (value: string): string =>
  value ? value.split('-').reverse().join('/') : '';
export const initialBirthDate = (value: string, today: Date): DateParts => {
  const [year, month, day] = value.split('-').map(Number);
  return clampBirthDate(
    year && month && day
      ? { year, month, day }
      : {
         year: today.getFullYear() - 18,
         month: today.getMonth() + 1,
         day: today.getDate(),
       },
    today,
  );
};

/** Keep the original calendar day even when the API sends an ISO timestamp. */
export function shortBirthDate(value: string | undefined, lang: 'en' | 'fr'): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day || month > 12 || day > daysInMonth(year, month)) return undefined;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date > new Date()) return undefined;
  return date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

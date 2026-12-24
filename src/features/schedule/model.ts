import type { BadgeTone } from '@/components/Badge';
import type { IconName } from '@/components/Icon';
import type { LocalePair } from '@/core/i18n';
import type { BlockKind, SchedBlock, SchedSite } from '@/data/mock/loktore';

import type { Appointment } from '../appointments/model';

export type ScheduleBlock = SchedBlock;
export type ScheduleSite = SchedSite;

export type { BlockKind };

export const BLOCK_TONE: Record<BlockKind, BadgeTone> = {
  avail: 'info',
  break: 'neutral',
  blocked: 'warning',
};

export const BLOCK_ICON: Record<BlockKind, IconName> = {
  avail: 'clockCheck',
  break: 'coffee',
  blocked: 'cancel',
};

/** Order of the kind toggle in the availability sheet. */
export const BLOCK_KINDS: readonly BlockKind[] = ['avail', 'break', 'blocked'];

export const DAYS_OF_WEEK: { key: string; label: LocalePair; short: LocalePair }[] = [
  { key: 'mon', label: ['Lundi', 'Monday'], short: ['Lun', 'Mon'] },
  { key: 'tue', label: ['Mardi', 'Tuesday'], short: ['Mar', 'Tue'] },
  { key: 'wed', label: ['Mercredi', 'Wednesday'], short: ['Mer', 'Wed'] },
  { key: 'thu', label: ['Jeudi', 'Thursday'], short: ['Jeu', 'Thu'] },
  { key: 'fri', label: ['Vendredi', 'Friday'], short: ['Ven', 'Fri'] },
  { key: 'sat', label: ['Samedi', 'Saturday'], short: ['Sam', 'Sat'] },
  { key: 'sun', label: ['Dimanche', 'Sunday'], short: ['Dim', 'Sun'] },
];

export const QUICK_ACTIONS: { key: BlockKind; label: LocalePair; icon: IconName }[] = [
  { key: 'avail', label: ['Ajouter une disponibilité', 'Add availability'], icon: 'plus' },
  { key: 'break', label: ['Planifier une pause', 'Schedule a break'], icon: 'clock' },
  { key: 'blocked', label: ['Bloquer du temps', 'Block time off'], icon: 'shieldOutline' },
];

/** The availability sheet's title for each kind ("Add availability", "Schedule a break", "Block time off"). */
export const titleForKind = (kind: BlockKind): LocalePair =>
  QUICK_ACTIONS.find((action) => action.key === kind)?.label ?? ['Ajouter une disponibilité', 'Add availability'];

/** Site key → the short site name appointments carry. */
export const siteNameForKey = (key: string): string => (key === 'marcory' ? 'Marcory' : 'Cocody');

const SLOTS_PER_HOUR = 2;

/** Hours spanned by an "HH:MM–HH:MM" range; 0 when it does not parse. */
export const rangeHours = (label: string): number => {
  const match = label.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  const start = Number(match[1]) + Number(match[2]) / 60;
  const end = Number(match[3]) + Number(match[4]) / 60;
  return Math.max(0, end - start);
};

export interface ScheduleStats {
  availHrs: number;
  booked: number;
  openSlots: number;
  utilization: number;
}

/** Ported from the web portal's schedule summary maths so the stat cards match the design. */
export const computeScheduleStats = (
  blocks: readonly ScheduleBlock[][],
  appointments: readonly Appointment[],
  siteName: string,
): ScheduleStats => {
  let hours = 0;
  blocks.forEach((day) =>
    day.forEach((block) => {
      if (block.kind === 'avail') hours += rangeHours(block.label[0]);
    }),
  );
  const availHrs = Math.round(hours);
  const booked = appointments.filter((appt) => appt.site === siteName && appt.st !== 'cancelled').length;
  const totalSlots = availHrs * SLOTS_PER_HOUR;
  return {
    availHrs,
    booked,
    openSlots: Math.max(0, totalSlots - booked),
    utilization: totalSlots ? Math.round((booked / totalSlots) * 100) : 0,
  };
};

/** Monday-based weekday index (0 = Monday) of a date. */
export const weekdayIndex = (date: Date): number => (date.getDay() + 6) % 7;

export const shiftWeeks = (date: Date, weeks: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + weeks * 7);

/** Monday of the week containing `date` (local time, midnight). */
export const startOfWeek = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - weekdayIndex(date));

/** The seven dates (Mon → Sun) of the week containing `date`. */
export const weekDates = (date: Date): Date[] => {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index));
};

export const isSameWeek = (a: Date, b: Date): boolean => startOfWeek(a).getTime() === startOfWeek(b).getTime();

/** "3 Aug – 9 Aug 2026" in the given locale. */
export const formatWeekRange = (date: Date, locale: string): string => {
  const days = weekDates(date);
  const first = days[0] ?? date;
  const last = days[6] ?? date;
  const short = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return `${short(first)} – ${short(last)} ${last.getFullYear()}`;
};

import type { BadgeTone } from '@/components/Badge';
import type { IconName } from '@/components/Icon';
import type { LocalePair } from '@/core/i18n';
import type { BlockKind, SchedBlock, SchedSite } from '@/data/mock/loktore';

import type { Appointment } from '../appointments/model';

export type ScheduleBlock = SchedBlock;
export type ScheduleSite = SchedSite;

export const BLOCK_TONE: Record<BlockKind, BadgeTone> = {
  avail: 'success',
  break: 'warning',
  blocked: 'neutral',
};

export const DAYS_OF_WEEK: { key: string; label: LocalePair; short: LocalePair }[] = [
  { key: 'mon', label: ['Lundi', 'Monday'], short: ['Lun', 'Mon'] },
  { key: 'tue', label: ['Mardi', 'Tuesday'], short: ['Mar', 'Tue'] },
  { key: 'wed', label: ['Mercredi', 'Wednesday'], short: ['Mer', 'Wed'] },
  { key: 'thu', label: ['Jeudi', 'Thursday'], short: ['Jeu', 'Thu'] },
  { key: 'fri', label: ['Vendredi', 'Friday'], short: ['Ven', 'Fri'] },
  { key: 'sat', label: ['Samedi', 'Saturday'], short: ['Sam', 'Sat'] },
  { key: 'sun', label: ['Dimanche', 'Sunday'], short: ['Dim', 'Sun'] },
];

export const QUICK_ACTIONS: { key: 'avail' | 'break' | 'block'; label: LocalePair; icon: IconName }[] = [
  { key: 'avail', label: ['Ajouter une disponibilité', 'Add availability'], icon: 'plus' },
  { key: 'break', label: ['Planifier une pause', 'Schedule a break'], icon: 'clock' },
  { key: 'block', label: ['Bloquer du temps', 'Block time off'], icon: 'shield' },
];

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

import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';

import type { BlockKind, ScheduleBlock, ScheduleSite } from '../model';

export interface AvailabilityInput {
  siteKey: string;
  /** Opening hours, a break, or time blocked off. Defaults to availability. */
  kind?: BlockKind;
  /** Weekly slot on a weekday (0 = Monday) or a one-off calendar date. */
  when: { kind: 'weekly'; day: number } | { kind: 'date'; date: string };
  start: string;
  end: string;
}

export const scheduleKeys = {
  all: ['schedule'] as const,
  sites: () => [...scheduleKeys.all, 'sites'] as const,
  blocks: (siteKey: string) => [...scheduleKeys.all, 'blocks', siteKey] as const,
};

export const getScheduleSites = (): Promise<ScheduleSite[]> => mockRequest(() => mockBackend.scheduleSites());

export const getScheduleBlocks = (siteKey: string, days: string[]): Promise<ScheduleBlock[][]> =>
  mockRequest(() => mockBackend.scheduleBlocks(siteKey, days));

export const addAvailability = (input: AvailabilityInput): Promise<void> => mockRequest(() => mockBackend.addAvailability(input));

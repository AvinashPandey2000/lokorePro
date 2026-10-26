import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { MockAttention, MockKpi } from '@/data/mock/loktore';
import type { LocalePair } from '@/core/i18n';

export interface DashboardSummary {
  /** Today's date as shown in the greeting, e.g. "Monday, 3 August 2026". */
  dayLabel: LocalePair;
  kpis: MockKpi[];
  weekBars: { label: LocalePair; value: number }[];
  attention: MockAttention[];
  profileStrength: number;
}

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: () => [...dashboardKeys.all, 'summary'] as const,
};

export const getDashboardSummary = (): Promise<DashboardSummary> => mockRequest(() => mockBackend.dashboard());

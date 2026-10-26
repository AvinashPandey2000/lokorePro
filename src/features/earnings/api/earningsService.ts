import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { LocalePair } from '@/core/i18n';
import type { MockEarnRow } from '@/data/mock/loktore';

export interface EarningsSummary {
  kpis: { label: LocalePair; value: string }[];
  rows: MockEarnRow[];
}

export const earningsKeys = {
  all: ['earnings'] as const,
  summary: () => [...earningsKeys.all, 'summary'] as const,
};

export const getEarnings = (): Promise<EarningsSummary> => mockRequest(() => mockBackend.earnings());

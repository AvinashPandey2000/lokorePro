import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { MockCenter } from '@/data/mock/loktore';

export type Center = MockCenter;

export const centerKeys = {
  all: ['centers'] as const,
  list: () => [...centerKeys.all, 'list'] as const,
};

export const getCenters = (): Promise<Center[]> => mockRequest(() => mockBackend.centers());

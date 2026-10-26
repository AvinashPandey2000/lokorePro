import { TIMING } from '@/constants/timings';

import { AppError } from './appError';

// Feature services run against the in-memory mock backend until the scheduling,
// patient and document pods are routed on the gateway (see `endpoints.ts`
// TODO). Resolving asynchronously — after a short latency outside tests — keeps
// the pending/refetch states real, so swapping a service body for `getJson`
// changes no screen code.

const isTestEnv = typeof jest !== 'undefined';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const mockRequest = async <T>(produce: () => T): Promise<T> => {
  if (!isTestEnv) {
    await wait(TIMING.MOCK_LATENCY_MS);
  }
  return produce();
};

export const mockNotFound = (what: string): AppError =>
  new AppError({ kind: 'notFound', message: `${what} not found`, status: 404 });

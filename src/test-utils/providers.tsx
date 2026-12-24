import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';

import { createAppStore } from '@/core/store/store';
import type { AppStore } from '@/core/store/store';
import { ThemeProvider } from '@/theme';

/** A fresh client per test: no shared cache, no retries, no GC timers left running. */
export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: 0 },
      mutations: { retry: false, gcTime: Infinity },
    },
  });

export interface TestContext {
  store: AppStore;
  queryClient: QueryClient;
}

export const createTestContext = (): TestContext => ({ store: createAppStore(), queryClient: createTestQueryClient() });

export const makeWrapper =
  ({ store, queryClient }: TestContext, scheme: 'light' | 'dark' = 'light') =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ReduxProvider store={store}>
        <ThemeProvider scheme={scheme}>
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </ThemeProvider>
      </ReduxProvider>
    );
  };

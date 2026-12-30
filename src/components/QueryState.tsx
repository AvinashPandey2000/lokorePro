import type { ReactNode } from 'react';

import { ErrorState } from './ErrorState';
import { SkeletonList, type SkeletonLayout } from './Skeleton';

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

export interface QueryStateProps<T> {
  query: QueryLike<T>;
  children: (data: T) => ReactNode;
  layout?: SkeletonLayout;
  skeleton?: ReactNode;
}

/**
 * Loading and error presentation for a screen's primary query (DESIGN_RULES
 * §6/§8): skeleton on the first load, full error state with Retry when nothing
 * is cached, and cached content kept visible during background refetches.
 */
export function QueryState<T>({ query, children, skeleton, layout }: QueryStateProps<T>) {
  if (query.data !== undefined) {
    return <>{children(query.data)}</>;
  }
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  }
  return <>{skeleton ?? <SkeletonList layout={layout} />}</>;
}

import { useQuery } from '@tanstack/react-query';

import { dashboardKeys, getDashboardSummary } from './api/dashboardService';

/** The dashboard is glanced at many times a day; refresh it at most every minute. */
const DASHBOARD_STALE_MS = 60_000;

export const useDashboardSummary = () =>
  useQuery({ queryKey: dashboardKeys.summary(), queryFn: getDashboardSummary, staleTime: DASHBOARD_STALE_MS });

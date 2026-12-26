import { router } from 'expo-router';

import { FluidGrid } from '@/components/FluidGrid';
import { StatCard } from '@/components/StatCard';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';
import { statuses } from '@/features/appointments/components/VisitFacts';

// A fresh request resets a previously mounted agenda tab's date and pagination.
export function openAgenda(centerId: string, view: 'today' | 'approvals', select: (id: string) => void) {
  select(centerId);
  router.navigate({ pathname: '/appointments', params: { centerId, view, request: String(Date.now()) } });
}

export function CenterStats({ center, select }: { center: Center; select: (id: string) => void }) {
  const { t, pick } = useLocale();
  return (
    <FluidGrid tabletCols={2}>
      <StatCard
        compact
        icon="calendar"
        value={center.totalToday}
        label={t('mobile.titleAppts')}
        onPress={() => openAgenda(center.centerId, 'today', select)}
      />
      <StatCard
        compact
        icon="clock"
        tone={center.pendingApprovalToday > 0 ? 'warning' : 'muted'}
        value={center.pendingApprovalToday}
        label={pick(statuses.to_approve.label)}
        onPress={() => openAgenda(center.centerId, 'approvals', select)}
      />
    </FluidGrid>
  );
}

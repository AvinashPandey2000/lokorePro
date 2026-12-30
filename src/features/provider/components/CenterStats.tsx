import { router } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';

import { FluidGrid } from '@/components/FluidGrid';
import { StatCard } from '@/components/StatCard';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';
import { statuses } from '@/features/appointments/components/VisitFacts';
import { hapticLight } from '@/utils/haptics';

// A fresh request resets a previously mounted agenda tab's date and pagination.
export function openAgenda(centerId: string, view: 'today' | 'approvals', select: (id: string) => void) {
  void hapticLight();
  select(centerId);
  router.navigate({ pathname: '/appointments', params: { centerId, view, request: String(Date.now()) } });
}

interface CenterStatsProps {
  center: Center;
  select: (id: string) => void;
  cardStyle?: StyleProp<ViewStyle>;
}

export function CenterStats({ center, select, cardStyle }: CenterStatsProps) {
  const { t, pick } = useLocale();
  return (
    <FluidGrid tabletCols={2}>
      <StatCard
        compact
        style={cardStyle}
        icon="calendar"
        value={center.totalToday}
        label={t('mobile.titleAppts')}
        onPress={() => openAgenda(center.centerId, 'today', select)}
      />
      <StatCard
        compact
        style={cardStyle}
        icon="clock"
        tone={center.pendingApprovalToday > 0 ? 'warning' : 'muted'}
        value={center.pendingApprovalToday}
        label={pick(statuses.to_approve.label)}
        onPress={() => openAgenda(center.centerId, 'approvals', select)}
      />
    </FluidGrid>
  );
}

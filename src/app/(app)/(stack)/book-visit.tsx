import { router, useLocalSearchParams } from 'expo-router';

import { EmptyState } from '@/components/EmptyState';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';
import { BookingForm } from '@/features/appointments/components/BookingForm';
import { today } from '@/features/appointments/components/VisitFacts';
import { useActiveCenter, useRights } from '@/features/provider/portalHooks';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/appointments');
}

function AuthorizedBooking({ center, date }: { center: Center; date: string }) {
  const rights = useRights(center.associationId);
  const { pick } = useLocale();
  if (rights.data?.canBookAppointments && !rights.isError)
    return (
      <BookingForm
        center={center}
        initialDate={date}
        onClose={close}
        onDone={day =>
          router.replace({
            pathname: '/appointments',
            params: { day, centerId: center.centerId, request: String(Date.now()) },
          })
        }
      />
    );
  return (
    <AppShellScreen title={pick(['Prendre rendez-vous', 'Book visit'])} onBack={close}>
      <QueryState query={rights} layout="people">
        {() => (
          <EmptyState icon="calendar" title={pick(['Réservation non autorisée', 'Booking unavailable'])} />
        )}
      </QueryState>
    </AppShellScreen>
  );
}

export default function BookVisit() {
  const { centerId, date } = useLocalSearchParams<{ centerId?: string; date?: string }>();
  const { centers, active } = useActiveCenter();
  const { pick, t } = useLocale();
  if (
    active &&
    !centers.isError &&
    (active.centerId === centerId || (centerId === undefined && centers.data?.length === 1))
  ) {
    const day =
      date &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date
        ? date
        : today();
    return <AuthorizedBooking key={active.associationId} center={active} date={day} />;
  }
  return (
    <AppShellScreen title={pick(['Prendre rendez-vous', 'Book visit'])} onBack={close}>
      <QueryState query={centers} layout="people">
        {() => <EmptyState icon="medicalHome" title={t('errors.notFound')} />}
      </QueryState>
    </AppShellScreen>
  );
}

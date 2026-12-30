import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FluidGrid } from '@/components/FluidGrid';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { IconTile } from '@/components/IconTile';
import { badgeColors } from '@/components/Badge';
import { SectionHeader } from '@/components/SectionHeader';
import { QueryState } from '@/components/QueryState';
import { Select } from '@/components/Select';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { CenterEmpty } from '@/features/provider/components/CenterPage';
import { CenterSwitcher } from '@/features/provider/components/CenterSwitcher';
import { useActiveCenter, useRights } from '@/features/provider/portalHooks';
import { VisitPrescriptionPanel } from '@/features/prescriptions/components/VisitPrescriptionPanel';
import { VisitDetails } from './VisitDetails';
import { useClock } from '@/hooks/useClock';
import { useIsOnline } from '@/hooks/useIsOnline';
import { birthDateLabel } from '@/utils/dateOfBirth';
import { hapticLight, saveFeedback } from '@/utils/haptics';

import type { Center, Status, Transition, Visit } from '../api/providerService';
import { pageSize, uuid } from '../api/providerService';
import { useCenters, useSaveVisit, useVisit, useVisits } from '../providerHooks';
import { RescheduleScreen } from './RescheduleScreen';
import { AgendaDay } from './AgendaDay';
import { statuses, today, useVisitStyles, VisitFacts } from './VisitFacts';

function CenterAgenda({
  center,
  picker,
  initialDay,
  approvals,
  prescriptions = false,
}: {
  center: Center;
  initialDay?: string;
  picker: ReactNode;
  approvals: boolean;
  prescriptions?: boolean;
}) {
  const { t, pick } = useLocale();
  const styles = useVisitStyles();
  const [date, setDate] = useState(() => initialDay && /^\d{4}-\d{2}-\d{2}$/.test(initialDay) && Number.isFinite(Date.parse(initialDay)) ? initialDay : today());
  const [status, setStatus] = useState<Status | 'all'>(approvals ? 'to_approve' : 'all');
  const [offset, setOffset] = useState(0);
  const rights = useRights(center.associationId);
  const visits = useVisits(center.centerId, {
    date: prescriptions ? undefined : date,
    offset,
    status: prescriptions ? 'completed' : status === 'all' ? undefined : status,
  });
  const filters: Status[] = [
    'to_approve',
    'pending',
    'confirmed',
    'rescheduled',
    'completed',
    'cancelled',
    'no_show',
  ];
  const all = pick(['Tous les statuts', 'All statuses']);
  const changeDate = (next: string) => {
    setDate(next);
    setOffset(0);
  };
  const book = !prescriptions && rights.data?.canBookAppointments && !rights.isError ? (
    <Button
      testID="book-visit-fab"
      hapticType="light"
      title={pick(['Prendre un rendez-vous', 'Book an appointment'])}
      fullWidth={false}
      iconLeft="calendarCheck"
      onPress={() => router.push({ pathname: '/book-visit', params: { centerId: center.centerId, date } })}
    />
  ) : null;
  return (
    <AppShellScreen
      title={prescriptions ? t('mobile.titleRx') : t('mobile.titleAppts')}
      onBack={prescriptions ? () => router.back() : undefined}
      floatingAction={book}
      contentStyle={!prescriptions && styles.agenda}
    >
      {picker}
      {prescriptions ? null : (
        <>
          <AgendaDay date={date} onChange={changeDate} />
          <View style={styles.toolbar} testID="appointment-toolbar">
            <View style={styles.flex}>
              {visits.data ? (
                <ThemedText variant="bodyMedium" accessibilityRole="header" accessibilityLiveRegion="polite">
                  {t('appointments.count', { count: visits.data.total })}
                </ThemedText>
              ) : null}
            </View>
            <View style={styles.filter}>
              <Select<Status | 'all'>
                filter={status === 'all' ? 'default' : statuses[status].tone}
                label={t('mobile.apptFieldStatus')}
                searchable={false}
                placeholder={all}
                value={status}
                options={[
                  { label: all, value: 'all', leading: <Icon name="filter" color="primaryStrong" /> },
                  ...filters.map(value => ({
                    value,
                    label: pick(statuses[value].label),
                    leading: (
                      <Icon name={statuses[value].icon} color={badgeColors[statuses[value].tone].fg} />
                    ),
                  })),
                ]}
                onChange={next => {
                  setStatus(next);
                  setOffset(0);
                }}
              />
            </View>
            {visits.isFetching ? (
              <ActivityIndicator style={styles.refreshing} accessibilityLabel={pick(['Actualiser', 'Refresh'])} />
            ) : (
              <IconButton
                icon="refresh"
                variant="plain"
                color="primaryStrong"
                accessibilityLabel={pick(['Actualiser', 'Refresh'])}
                onPress={() => void visits.refetch()}
              />
            )}
          </View>
          <QueryState query={rights} layout="field">
            {data =>
              data.canBookAppointments && !rights.isError ? null : (
                <Banner
                  tone="info"
                  message={pick([
                    'Réservation indisponible dans ce centre.',
                    'Booking is unavailable at this center.',
                  ])}
                />
              )
            }
          </QueryState>
        </>
      )}
      <QueryState query={visits} layout="agenda">
        {data => (
          <>
            {prescriptions ? (
              <View style={styles.head}>
                <ThemedText variant="title" accessibilityRole="header" accessibilityLiveRegion="polite">
                  {pick(['Consultations terminées', 'Completed visits']) + ' (' + data.total + ')'}
                </ThemedText>
                <Button
                  iconLeft="refresh"
                  variant="ghost"
                  size="compact"
                  fullWidth={false}
                  loading={visits.isFetching}
                  title={pick(['Actualiser', 'Refresh'])}
                  onPress={() => void visits.refetch()}
                />
              </View>
            ) : null}
            {visits.isError ? <Banner message={t('errors.actionFailed')} /> : null}
            {prescriptions && data.items.length ? (
              <ThemedText color="textMuted">
                {pick([
                  'Sélectionnez une consultation pour voir ou rédiger une ordonnance.',
                  'Select a visit to view or write a prescription.',
                ])}
              </ThemedText>
            ) : null}
            {data.items.length ? (
              data.items.map(visit => (
                <VisitFacts
                  key={visit.id}
                  visit={visit}
                  onPress={() => {
                    void hapticLight();
                    router.push({
                      pathname: '/appointment/[id]',
                      params: { id: visit.id, centerId: center.centerId },
                    });
                  }}
                />
              ))
            ) : (
              <Card padded={false}>
                <EmptyState
                  style={styles.empty}
                  icon={prescriptions ? 'clipboard' : 'calendar'}
                  title={
                    prescriptions
                      ? pick(['Aucune consultation terminée', 'No completed visits'])
                      : status === 'all'
                        ? pick(['Aucun rendez-vous ce jour', 'No appointments on this day'])
                        : pick(['Aucun rendez-vous pour ce statut', 'No matching appointments'])
                  }
                  message={
                    prescriptions
                      ? pick([
                          'Vous pourrez consulter ou rédiger une ordonnance après une consultation.',
                          'Once a visit is complete, you can view or write its prescription here.',
                        ])
                      : status === 'all'
                        ? pick([
                            'Sélectionnez une autre date pour consulter votre agenda.',
                            'Choose another date to see your schedule.',
                          ])
                        : pick(['Essayez un autre statut ou une autre date.', 'Try another status or date.'])
                  }
                  action={
                    !prescriptions && status !== 'all' ? (
                      <Button
                        variant="secondary"
                        size="compact"
                        title={pick(['Tous les statuts', 'Show all statuses'])}
                        onPress={() => {
                          setStatus('all');
                          setOffset(0);
                        }}
                      />
                    ) : undefined
                  }
                />
              </Card>
            )}
            {offset > 0 ? (
              <Button
                variant="secondary"
                title={pick(['Précédent', 'Previous'])}
                onPress={() => setOffset(offset - pageSize)}
              />
            ) : null}
            {offset + pageSize < data.total ? (
              <Button
                variant="secondary"
                title={pick(['Suivant', 'Next'])}
                onPress={() => setOffset(offset + pageSize)}
              />
            ) : null}
          </>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

export function ProviderAgenda({ prescriptions = false }: { prescriptions?: boolean } = {}) {
  const { t } = useLocale();
  const params = useLocalSearchParams<{ day?: string; view?: string; request?: string; centerId?: string }>();
  const { active, centers, select } = useActiveCenter();
  if (!active) {
    return (
      <AppShellScreen
        title={prescriptions ? t('mobile.titleRx') : t('mobile.titleAppts')}
        onBack={prescriptions ? () => router.back() : undefined}
      >
        <QueryState query={centers} layout="agenda">{() => <CenterEmpty centers={centers} />}</QueryState>
      </AppShellScreen>
    );
  }
  return (
    <CenterAgenda
      key={active.associationId + ':' + (params.request ?? '')}
      center={active}
      initialDay={params.centerId === active.centerId ? params.day : undefined}
      picker={<CenterSwitcher agenda={!prescriptions} compact={prescriptions} active={active} centers={centers.data ?? []} select={select} />}
      approvals={!prescriptions && params.view === 'approvals' && params.centerId === active.centerId}
      prescriptions={prescriptions}
    />
  );
}

function VisitActions({ center, visit }: { center: Center; visit: Visit }) {
  const { t, pick } = useLocale();
  const styles = useVisitStyles();
  const online = useIsOnline();
  const save = useSaveVisit(center.centerId);
  const now = useClock();
  const [action, setAction] = useState<Transition | null>(null);
  const [move, setMove] = useState(false);
  if (move) return <RescheduleScreen center={center} original={visit} onClose={() => setMove(false)} />;
  const pending = visit.status === 'pending' || visit.status === 'to_approve';
  const active = pending || visit.status === 'confirmed' || visit.status === 'rescheduled';
  const labels: Record<Transition, string> = {
    confirmed: pick(['Confirmer le rendez-vous', 'Confirm appointment']),
    completed: pick(['Terminer la consultation', 'Complete visit']),
    no_show: pick(['Patient absent', 'Patient didn’t attend']),
    cancelled: pick(['Annuler le rendez-vous', 'Cancel appointment']),
  };
  const cancelling = action === 'cancelled';
  // The API provides a calendar date and a zero-padded local HH:mm.
  const day = today(now);
  const canRecordOutcome = (visit.status === 'confirmed' || visit.status === 'rescheduled') &&
    (visit.appointmentDate < day || (visit.appointmentDate === day && visit.startTime <= now.toTimeString().slice(0, 5)));
  const submit = (status: Transition) => {
    if (!online || save.isPending) return;
    save.mutate({ kind: 'status', id: visit.id, status }, {
      ...saveFeedback(),
      onSettled: () => setAction(null),
    });
  };
  return (
    <AppShellScreen title={t('mobile.titleApptDetail')} onBack={backFromDetail}>
      <VisitFacts visit={visit} centerName={center.centerName} />
      <Banner
        message={!online ? t('errors.offlineBanner') : save.isError ? t('errors.actionFailed') : null}
      />
      {active ? (
        action && (cancelling || canRecordOutcome) ? (
          <Card style={styles.group}>
            {cancelling ? (
              <View style={styles.identity} accessibilityLiveRegion="polite">
                <IconTile icon="cancel" tone="danger" round />
                <View style={[styles.flex, styles.compact]}>
                  <SectionHeader title={pick(['Annuler ce rendez-vous ?', 'Cancel this appointment?'])} />
                  <ThemedText weight="semibold">
                    {birthDateLabel(visit.appointmentDate) + ' · ' + visit.startTime}
                  </ThemedText>
                  <ThemedText variant="label" color="textMuted">
                    {pick(['Cette annulation est définitive.', 'This action cannot be undone.'])}
                  </ThemedText>
                </View>
              </View>
            ) : (
              <>
                <SectionHeader title={pick(['Confirmer la modification', 'Confirm change'])} />
                <Banner
                  tone="warning"
                  message={pick(['Cette action est définitive.', 'This action cannot be undone.'])}
                />
              </>
            )}
            <FluidGrid phoneCols={cancelling ? 2 : 1} tabletCols={cancelling ? 2 : 1}>
              <Button
                paired
                title={cancelling ? pick(['Conserver', 'Keep visit']) : t('common.back')}
                variant={cancelling ? 'secondary' : 'ghost'}
                disabled={save.isPending}
                onPress={() => setAction(null)}
              />
              <Button
                paired
                title={cancelling ? pick(['Oui, annuler', 'Yes, cancel']) : labels[action]}
                variant={action === 'completed' ? 'primary' : 'destructive'}
                disabled={!online}
                loading={save.isPending}
                onPress={() => submit(action)}
              />
            </FluidGrid>
          </Card>
        ) : (
          <View style={styles.compact}>
            {pending ? (
              <Button
                title={labels.confirmed}
                iconLeft="checkCircle"
                disabled={!online || save.isPending}
                loading={save.isPending}
                onPress={() => submit('confirmed')}
              />
            ) : null}
            {canRecordOutcome ? (
              <Button
                title={labels.completed}
                iconLeft="checkAll"
                disabled={!online || save.isPending}
                onPress={() => setAction('completed')}
              />
            ) : null}
            <FluidGrid tabletCols={2}>
              {visit.serviceId ? (
                <Button
                  paired
                  size="compact"
                  variant="secondary"
                  title={t('mobile.reschedule')}
                  iconLeft="calendar"
                  disabled={save.isPending}
                  onPress={() => setMove(true)}
                />
              ) : null}
              <Button
                paired
                size="compact"
                title={pick(['Annuler le RDV', 'Cancel visit'])}
                accessibilityLabel={labels.cancelled}
                iconLeft="cancel"
                variant="dangerSoft"
                disabled={!online || save.isPending}
                onPress={() => setAction('cancelled')}
              />
            </FluidGrid>
            {canRecordOutcome ? (
              <Button
                size="compact"
                title={labels.no_show}
                iconLeft="noShow"
                variant="ghost"
                disabled={!online || save.isPending}
                onPress={() => setAction('no_show')}
              />
            ) : null}
          </View>
        )
      ) : null}
      {visit.status === 'completed' ? <VisitPrescriptionPanel visit={visit} center={center} /> : null}
      <VisitDetails visit={visit} editable={active && !save.isPending && !action} />
    </AppShellScreen>
  );
}

function backFromDetail() {
  if (router.canGoBack()) router.back();
  else router.replace('/appointments');
}

export function ProviderDetail() {
  const { t } = useLocale();
  const { id, centerId } = useLocalSearchParams<{ id: string; centerId?: string }>();
  const centers = useCenters();
  const center =
    centers.data?.find(item => item.centerId === centerId) ??
    (!centerId && centers.data?.length === 1 ? centers.data[0] : undefined);
  const visit = useVisit(center?.centerId ?? '', id);
  if (center && uuid(id) && visit.data)
    return <VisitActions key={visit.data.id} visit={visit.data} center={center} />;
  return (
    <AppShellScreen title={t('mobile.titleApptDetail')} onBack={backFromDetail}>
      <QueryState query={centers} layout="details">
        {() =>
          center && uuid(id) ? (
            <QueryState query={visit} layout="details">{() => null}</QueryState>
          ) : (
            <EmptyState
              title={t('errors.notFound')}
              action={
                <Button title={t('mobile.titleAppts')} onPress={() => router.replace('/appointments')} />
              }
            />
          )
        }
      </QueryState>
    </AppShellScreen>
  );
}

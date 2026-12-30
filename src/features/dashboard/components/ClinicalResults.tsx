import { router } from 'expo-router';
import { useState } from 'react';

import { SkeletonList } from '@/components/Skeleton';
import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { uuid } from '@/features/appointments/api/providerService';
import { statuses } from '@/features/appointments/components/VisitFacts';
import { useAccount } from '@/features/invitations/managementHooks';
import { slotLabel } from '@/utils/dateTime';
import type { SearchVisit } from '../clinicalSearch';
import { birthDateLabel } from '@/utils/dateOfBirth';
import { hapticLight } from '@/utils/haptics';

import { findMatches, useSearchDirectory, useSearchVisits } from '../clinicalSearch';

interface Props {
  center: string;
  term: string;
  upcoming: boolean;
  day: string;
  time: string;
  close: () => void;
}

type Pages = ReturnType<typeof useSearchVisits> | ReturnType<typeof useSearchDirectory>;

export function PageAction({ query, label, onPress }: { query: Pages; label: string; onPress?: () => void }) {
  const { t } = useLocale();
  if (!query.hasNextPage && !query.isError) return null;
  return (
    <Button
      variant="ghost"
      size="compact"
      title={query.isError ? t('common.retry') : label}
      loading={query.isFetching}
      onPress={() => {
        if (query.isFetching) return;
        if (query.isError && !query.isFetchNextPageError) void query.refetch();
        else {
          onPress?.();
          void query.fetchNextPage();
        }
      }}
    />
  );
}

const step = 6;

export function ClinicalResults({ center, term, upcoming, day, time, close }: Props) {
  const { t, pick } = useLocale();
  const [selected, setSelected] = useState<string>();
  const [shown, setShown] = useState(step);
  const account = useAccount();
  const admin = account.data?.admin && !account.isError ? account.data.id : undefined;
  const directory = useSearchDirectory(center, admin, selected || upcoming ? '' : term);
  const patientId = selected ?? (uuid(term) ? term.toLowerCase() : undefined);
  const visits = useSearchVisits(center, patientId, upcoming ? day : undefined);
  const { patients, appointments } = findMatches(
    visits.isError && !visits.isFetchNextPageError
      ? []
      : (visits.data?.pages.flatMap(page => page.items) ?? []),
    directory.isError && !directory.isFetchNextPageError
      ? []
      : (directory.data?.pages.flatMap(page => page.items) ?? []),
    selected ? '' : term,
    upcoming,
    day,
    time,
  );
  const paused = visits.isPaused || directory.isPaused;
  const busy = visits.isFetching || directory.isFetching || (!selected && !upcoming && account.isFetching);
  const more = visits.hasNextPage || directory.hasNextPage;
  const failed = visits.isError || directory.isError;
  const empty = !patients.length && !appointments.length;
  return (
    <>
      {selected ? (
        <Button
          title={t('common.back')}
          iconLeft="chevronLeft"
          size="compact"
          variant="ghost"
          onPress={() => {
            setSelected(undefined);
            setShown(step);
          }}
        />
      ) : null}
      {patients.length ? (
        <ThemedText variant="label" weight="semibold">
          {t('mobile.tabPatients')}
        </ThemedText>
      ) : null}
      {patients.slice(0, shown).map(patient => (
        <ListRow
          key={patient.id}
          title={patient.name}
          subtitle={pick(['Voir les rendez-vous', 'View appointments']) + ' · …' + patient.id.slice(-6)}
          showChevron
          onPress={() => {
            setSelected(patient.id);
            setShown(step);
          }}
        />
      ))}
      {directory.isError ? (
        <ThemedText color="textMuted">
          {pick(['Annuaire du centre indisponible.', 'Centre directory unavailable.'])}
        </ThemedText>
      ) : null}
      <PageAction query={directory} label={pick(['Plus de patients', 'More patients'])} />
      {appointments.length ? (
        <ThemedText variant="label" weight="semibold">
          {upcoming ? pick(['Rendez-vous à venir', 'Upcoming appointments']) : t('mobile.titleAppts')}
        </ThemedText>
      ) : null}
      <VisitRows appointments={appointments.slice(0, shown)} center={center} close={close} />
      {paused ? <ThemedText color="textMuted">{t('errors.offlineBanner')}</ThemedText> : null}
      {empty && !failed && !paused && busy ? (
        <SkeletonList layout={upcoming || selected ? 'agenda' : 'people'} />
      ) : empty && !failed && !paused ? (
        <ThemedText color="textMuted" accessibilityLiveRegion="polite">
          {more
            ? pick([
                'Aucun résultat dans les pages consultées.',
                'No matches in the pages searched so far.',
              ])
            : t('common.noResults')}
        </ThemedText>
      ) : null}
      {visits.isError ? (
        <ThemedText color="danger">
          {pick(['Rendez-vous indisponibles.', 'Could not load appointments.'])}
        </ThemedText>
      ) : null}
      {Math.max(patients.length, appointments.length) > shown ? (
        <Button
          variant="ghost"
          size="compact"
          title={pick(['Voir plus', 'Show more'])}
          onPress={() => setShown(shown + step)}
        />
      ) : (
        <PageAction query={visits} label={pick(['Rechercher dans la suite', 'Search more appointments'])} />
      )}
      {!admin && !account.isPending && !selected && !upcoming && /^\+?[\d ().-]{7,}$/.test(term) ? (
        <ThemedText variant="label" color="textMuted">
          {pick([
            'La recherche par téléphone nécessite un accès à l’annuaire.',
            'Phone search requires centre directory access.',
          ])}
        </ThemedText>
      ) : null}
    </>
  );
}

export function VisitRows({
  appointments,
  center,
  close,
}: {
  appointments: readonly SearchVisit[];
  center: string;
  close?: () => void;
}) {
  const { pick } = useLocale();
  return (
    <>
      {appointments.map((visit, index) => (
        <ListRow
          key={visit.id}
          leading={!close ? <IconTile icon={statuses[visit.status].icon} /> : undefined}
          last={index === appointments.length - 1}
          title={
            !close
              ? birthDateLabel(visit.appointmentDate) + ' · ' + slotLabel(visit.startTime)
              : visit.familyMemberName ||
                (visit.familyMemberId ? pick(['Membre de la famille', 'Family member']) : visit.patientName)
          }
          subtitle={[
            close && birthDateLabel(visit.appointmentDate),
            close && slotLabel(visit.startTime),
            pick(statuses[visit.status].label),
            visit.reference,
          ]
            .filter(Boolean)
            .join(' · ')}
          showChevron
          onPress={() => {
            void hapticLight();
            close?.();
            router.push({ pathname: '/appointment/[id]', params: { id: visit.id, centerId: center } });
          }}
        />
      ))}
    </>
  );
}

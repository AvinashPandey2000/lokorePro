import { router } from 'expo-router';
import { useState } from 'react';

import { useClock } from '@/hooks/useClock';
import { SkeletonList } from '@/components/Skeleton';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { birthDateLabel, birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts, slotLabel } from '@/utils/dateTime';
import type { SearchVisit } from '@/features/dashboard/clinicalSearch';
import { badgeColors } from '@/components/Badge';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { uuid } from '@/features/appointments/api/providerService';
import type { Center } from '@/features/appointments/api/providerService';
import { statuses, useVisitStyles } from '@/features/appointments/components/VisitFacts';
import { SectionHeader } from '@/components/SectionHeader';
import { normalizeSearch, useSearchVisits } from '@/features/dashboard/clinicalSearch';
import { PageAction, VisitRows } from '@/features/dashboard/components/ClinicalResults';
import { CenterScope } from '@/features/provider/components/Portal';
import { useRights } from '@/features/provider/portalHooks';
import { hapticLight } from '@/utils/haptics';

interface Detail {
  id: string;
  centerId?: string;
}

export function ProviderPatients({ detail }: { detail?: Detail }) {
  const { t } = useLocale();
  return (
    <AppShellScreen
      title={detail ? t('mobile.titlePatient') : t('mobile.titlePatients')}
      onBack={detail ? () => (router.canGoBack() ? router.back() : router.replace('/patients')) : undefined}
    >
      <CenterScope layout={detail ? 'profile' : 'people'} compact customPlacement={!!detail}>
        {(center, _, centers) =>
          detail &&
          (!uuid(detail.id) ||
            (detail.centerId ? detail.centerId !== center.centerId : centers.length !== 1)) ? (
            <EmptyState icon="users" title={t('errors.notFound')} />
          ) : (
            <PatientAccess key={center.centerId} center={center} id={detail?.id} />
          )
        }
      </CenterScope>
    </AppShellScreen>
  );
}

function PatientAccess({ center, id }: { center: Center; id?: string }) {
  const rights = useRights(center.associationId);
  const { pick } = useLocale();
  return (
    <QueryState query={rights} layout={id ? 'profile' : 'people'}>
      {data =>
        data.canSeePatientRecords && !rights.isError ? (
          <PatientVisits key={id} center={center} id={id} />
        ) : (
          <EmptyState
            icon="users"
            title={pick([
              'Accès aux dossiers non autorisé dans ce centre.',
              'Patient records are restricted at this center.',
            ])}
          />
        )
      }
    </QueryState>
  );
}

type Filter = 'all' | 'next' | 'last';

interface FileSummary {
  name: string;
  last?: string;
  next?: string;
  matches: boolean;
  latest: SearchVisit;
}

// Match a reference against any visit, then show the patient's full loaded history.
export function patientSummaries(rows: readonly SearchVisit[], term: string, now: string) {
  const files = new Map<string, FileSummary>();
  for (const row of rows) {
    const file: FileSummary = files.get(row.patientId) ?? {
      name: row.patientName,
      matches: false,
      latest: row,
    };
    file.matches ||= normalizeSearch(row.patientName + ' ' + row.reference + ' ' + row.patientId).includes(
      term,
    );
    const start = row.appointmentDate + row.startTime;
    if (start > file.latest.appointmentDate + file.latest.startTime) file.latest = row;
    if (row.status === 'completed' && start <= now && (!file.last || start > file.last)) file.last = start;
    if (row.status === 'confirmed' && start >= now && (!file.next || start < file.next)) file.next = start;
    files.set(row.patientId, file);
  }
  return Array.from(files).filter(([, file]) => file.matches);
}

function VisitSummary({ file }: { file: FileSummary }) {
  const { t, pick } = useLocale();
  const { last, next, latest } = file;
  if (!last && !next) {
    const status = statuses[latest.status];
    return (
      <MetaText icon={status.icon} color={badgeColors[status.tone].fg} variant="label">
        {pick(status.label) + ' · ' + birthDateLabel(latest.appointmentDate)}
      </MetaText>
    );
  }
  return (
    <>
      {next ? (
        <MetaText icon="calendarCheck" variant="label" color="primaryStrong">
          {pick(['À venir', 'Upcoming']) +
            ' · ' +
            birthDateLabel(next.slice(0, 10)) +
            ' · ' +
            slotLabel(next.slice(10))}
        </MetaText>
      ) : null}
      {last ? (
        <MetaText icon="history" variant="label" color="textBody">
          {t('patients.lastVisit') + ' · ' + birthDateLabel(last.slice(0, 10))}
        </MetaText>
      ) : null}
    </>
  );
}

function PatientVisits({ center, id }: { center: Center; id?: string }) {
  const { t, pick } = useLocale();
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(10);
  const styles = useVisitStyles();
  const visits = useSearchVisits(center.centerId, id);
  const term = normalizeSearch(search);
  // A dependent shares the account ID. Never merge their history into the account holder's file.
  const rows =
    visits.isError && !visits.isFetchNextPageError
      ? []
      : (visits.data?.pages
          .flatMap(page => page.items)
          .filter(row => !row.familyMemberId && !row.familyMemberName) ?? []);
  const [filter, setFilter] = useState<Filter>('all');
  const now = useClock();
  const files = patientSummaries(
    rows,
    term,
    birthDateValue(calendarParts(now)) + now.toTimeString().slice(0, 5),
  );
  const patients = files.filter(([, file]) => filter === 'all' || file[filter]);
  const count = (key: Filter) =>
    visits.data && !visits.isError
      ? files.filter(([, file]) => key === 'all' || file[key]).length
      : undefined;
  const upcoming = pick(['À venir', 'Upcoming']);
  const more = pick(['Voir plus', 'Show more']);
  const showMore = () => setLimit(limit + 10);
  const label = t('mobile.searchPatient');
  return (
    <>
      {id ? (
        <MetaText icon="medicalHome">{center.centerName}</MetaText>
      ) : (
        <>
          <TextField
            leftIcon="search"
            value={search}
            onChangeText={value => {
              setSearch(value);
              setLimit(10);
            }}
            placeholder={label}
            accessibilityLabel={label}
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            returnKeyType="search"
          />
          <UnderlineTabs<Filter>
            tabs={[
              { key: 'all', label: t('mobile.subAll'), count: count('all') },
              { key: 'next', label: upcoming, count: count('next') },
              { key: 'last', label: pick(['Passés', 'Past visits']), count: count('last') },
            ]}
            value={filter}
            onChange={key => {
              setFilter(key);
              setLimit(10);
            }}
          />
          {visits.hasNextPage ? (
            <MetaText icon="info">
              {pick(['Résultats des pages chargées', 'Based on loaded appointments'])}
            </MetaText>
          ) : null}
        </>
      )}
      <Card elevated>
        {patients.slice(0, limit).map(([patientId, file], index) => (
          <ListRow
            key={patientId}
            last={index === Math.min(limit, patients.length) - 1}
            title={file.name}
            leading={<Avatar name={file.name} tone="muted" />}
            details={id ? undefined : <VisitSummary file={file} />}
            subtitle={'ID · …' + patientId.slice(-6)}
            showChevron={!id}
            onPress={
              id
                ? undefined
                : () => {
                    void hapticLight();
                    router.push({
                      pathname: '/patient/[id]',
                      params: { id: patientId, centerId: center.centerId },
                    });
                  }
            }
          />
        ))}
        {id && rows.length ? (
          <>
            <SectionHeader title={t('mobile.titleAppts')} style={styles.divider} />
            <VisitRows center={center.centerId} appointments={rows.slice(0, limit)} />
          </>
        ) : null}
        {!patients.length && visits.isFetching && !visits.isPaused && !visits.isError ? (
          <SkeletonList layout={id ? 'agenda' : 'people'} />
        ) : visits.isPaused || visits.isError || !patients.length ? (
          <ThemedText color="textMuted" accessibilityLiveRegion="polite">
            {visits.isPaused
              ? t('errors.offlineBanner')
              : visits.isError
                ? t('errors.actionFailed')
                : visits.hasNextPage
                  ? pick([
                      'Aucun résultat dans les pages consultées.',
                      'No matches in the pages searched so far.',
                    ])
                  : term
                    ? t('common.noResults')
                    : filter === 'next'
                      ? pick(['Aucun rendez-vous confirmé à venir.', 'No upcoming confirmed appointments.'])
                      : filter === 'last'
                        ? pick(['Aucune consultation terminée.', 'No completed visits.'])
                        : id
                          ? t('mobile.emptyAppts')
                          : t('mobile.emptyPatients')}
          </ThemedText>
        ) : null}
        {(id ? rows.length : patients.length) > limit ? (
          <Button variant="ghost" title={more} onPress={showMore} />
        ) : (
          <PageAction query={visits} label={more} onPress={showMore} />
        )}
      </Card>
    </>
  );
}

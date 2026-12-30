import { useState } from 'react';
import { View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { DateField } from '@/components/DateField';
import { EmptyState } from '@/components/EmptyState';
import { FluidGrid } from '@/components/FluidGrid';
import { IconButton } from '@/components/IconButton';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { Segmented } from '@/components/Segmented';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { TimeField } from '@/components/TimeField';
import { isAppError } from '@/core/api/appError';
import { useLocale } from '@/core/i18n/useLocale';
import type { Mode } from '@/features/appointments/api/providerService';
import { modes, today, useVisitStyles } from '@/features/appointments/components/VisitFacts';
import { permissionLabels } from '@/features/provider/permissionLabels';
import { useIsOnline } from '@/hooks/useIsOnline';
import { iconSize } from '@/theme';
import { birthDateLabel } from '@/utils/dateOfBirth';
import { slotLabel } from '@/utils/dateTime';
import { saveFeedback } from '@/utils/haptics';

import { associationRights, validAbsence, validPeriod } from '../api/associationService';
import type {
  Absence,
  AbsenceInput,
  AssociationRights as Rights,
  Period,
  PeriodInput,
  Scope,
} from '../api/associationService';
import {
  useCalendarEntries,
  useAssociationRights,
  useAssociationServices,
  useScheduleChange,
} from '../associationHooks';
import { DAYS_OF_WEEK } from '../model';

interface PanelProps {
  scope: Scope;
  editable: boolean;
}
type Change = ReturnType<typeof useScheduleChange>;

const MODES: readonly Mode[] = ['f2f', 'tel', 'dom'];
const FAR_FUTURE = new Date(9999, 11, 31);
/** The API week starts on Sunday, the app's on Monday. */
const dayLabel = (dayOfWeek: number) => DAYS_OF_WEEK[(dayOfWeek + 6) % 7]?.label ?? (['', ''] as const);
const weekOrder = (period: Period) =>
  ((period.dayOfWeek + 6) % 7) * 10_000 + Number(period.startTime.replace(':', ''));

function ChangeError({ change }: { change: Change }) {
  const { t, pick } = useLocale();
  const online = useIsOnline();
  if (!online) return <Banner message={t('errors.offlineBanner')} />;
  if (!change.isError) return null;
  const refused = isAppError(change.error) && change.error.code === 'MODE_NOT_ALLOWED';
  return (
    <Banner
      message={
        refused
          ? pick([
              'Ce centre n’accepte pas ce type de consultation.',
              'This centre does not accept this consultation type.',
            ])
          : t('errors.actionFailed')
      }
    />
  );
}

type Entry = Period | Absence;
type Draft = PeriodInput | AbsenceInput;

function Editor({
  scope,
  entry,
  hours,
  title,
  onClose,
}: {
  scope: Scope;
  entry?: Entry;
  hours: boolean;
  title: string;
  onClose: () => void;
}) {
  const { t, pick } = useLocale();
  const styles = useVisitStyles();
  const change = useScheduleChange(scope);
  const online = useIsOnline();
  const [draft, setDraft] = useState<Draft>(
    () =>
      entry ??
      (hours
        ? {
            dayOfWeek: 1,
            startTime: '08:00',
            endTime: '12:00',
            effectiveFrom: today(),
            effectiveTo: null,
            modes: ['f2f'],
          }
        : { dateFrom: today(), dateTo: today(), allDay: true, timeFrom: null, timeTo: null }),
  );
  const update = (patch: Partial<Draft>) => {
    if (change.isPending) return;
    change.reset();
    setDraft(current => ({ ...current, ...patch }));
  };
  const period = 'dayOfWeek' in draft;
  const previous = entry && 'dayOfWeek' in entry ? entry : undefined;
  const missingMode = period && !draft.modes.length && previous?.modes.length !== 0;
  const valid = period ? validPeriod(draft) && !missingMode : validAbsence(draft);
  const start = period ? draft.startTime : (draft.timeFrom ?? '');
  const end = period ? draft.endTime : (draft.timeTo ?? '');
  const from = period ? draft.effectiveFrom : draft.dateFrom;
  const until = period ? draft.effectiveTo : draft.dateTo;
  const close = () => {
    if (!change.isPending) onClose();
  };
  const save = () => {
    if (!valid || !online || change.isPending) return;
    change.mutate(
      period
        ? previous
          ? { kind: 'updatePeriod', previous, input: draft }
          : { kind: 'createPeriod', input: draft }
        : { kind: 'saveAbsence', id: entry?.id, input: draft },
      saveFeedback(onClose),
    );
  };
  const dates = (
    <>
      <DateField
        label={period ? pick(['À partir du', 'Effective from']) : pick(['Du', 'From'])}
        placeholder={pick(['Sans date', 'No date'])}
        value={from ?? ''}
        maximumDate={FAR_FUTURE}
        initialDate={new Date()}
        onChange={value =>
          update(
            period
              ? { effectiveFrom: value }
              : { dateFrom: value, dateTo: draft.dateTo < value ? value : draft.dateTo },
          )
        }
      />
      <DateField
        label={period ? pick(['Jusqu’au (facultatif)', 'Until (optional)']) : pick(['Au', 'To'])}
        placeholder={pick(['Sans fin', 'No end date'])}
        value={until ?? ''}
        minimumDate={from ? new Date(from + 'T00:00:00') : undefined}
        maximumDate={FAR_FUTURE}
        initialDate={new Date()}
        onChange={value => update(period ? { effectiveTo: value } : { dateTo: value })}
        error={
          from && until && until < from
            ? pick(['Date antérieure au début.', 'Choose the start date or later.'])
            : null
        }
      />
    </>
  );
  return (
    <Sheet visible title={title} closeLabel={t('common.close')} onClose={close}>
      <View pointerEvents={change.isPending ? 'none' : 'auto'} style={styles.controls}>
        {period ? (
          <Select
            label={pick(['Jour', 'Day'])}
            placeholder={pick(['Jour', 'Day'])}
            searchable={false}
            value={String(draft.dayOfWeek)}
            options={[1, 2, 3, 4, 5, 6, 0].map(value => ({
              value: String(value),
              label: pick(dayLabel(value)),
            }))}
            onChange={value => update({ dayOfWeek: Number(value) })}
          />
        ) : (
          <>
            {dates}
            <Checkbox
              label={pick(['Toute la journée', 'All day'])}
              checked={draft.allDay}
              onChange={allDay => update({ allDay, timeFrom: start || '08:00', timeTo: end || '12:00' })}
            />
          </>
        )}
        {period || !draft.allDay ? (
          <FluidGrid tabletCols={2}>
            <TimeField
              label={pick(['Début', 'Start'])}
              value={start}
              onChange={value => update(period ? { startTime: value } : { timeFrom: value })}
            />
            <TimeField
              label={pick(['Fin', 'End'])}
              value={end}
              onChange={value => update(period ? { endTime: value } : { timeTo: value })}
              error={end > start ? null : pick(['La fin doit suivre le début.', 'End must be after start.'])}
            />
          </FluidGrid>
        ) : null}
        {period ? (
          <>
            <ThemedText weight="semibold">{pick(['Types de consultation', 'Consultation types'])}</ThemedText>
            {MODES.map(mode => (
              <Checkbox
                key={mode}
                label={pick(modes[mode])}
                checked={draft.modes.includes(mode)}
                onChange={checked =>
                  update({ modes: checked ? [...draft.modes, mode] : draft.modes.filter(m => m !== mode) })
                }
              />
            ))}
            {missingMode ? (
              <Banner message={pick(['Choisissez au moins un type.', 'Select at least one type.'])} />
            ) : null}
            {dates}
            {until ? (
              <Button
                variant="ghost"
                size="compact"
                title={pick(['Retirer la date de fin', 'Clear end date'])}
                onPress={() => update({ effectiveTo: null })}
              />
            ) : null}
          </>
        ) : null}
      </View>
      <ChangeError change={change} />
      <Button
        title={t('common.save')}
        disabled={!valid || !online}
        loading={change.isPending}
        onPress={save}
      />
      <Button title={t('common.cancel')} variant="ghost" disabled={change.isPending} onPress={close} />
    </Sheet>
  );
}

function CalendarEntries({ scope, editable, hours }: PanelProps & { hours: boolean }) {
  const { t, pick } = useLocale();
  const styles = useVisitStyles();
  const query = useCalendarEntries(scope, hours);
  const change = useScheduleChange(scope);
  const online = useIsOnline();
  const [form, setForm] = useState<Entry | 'new' | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  const add = hours
    ? pick(['Ajouter une présence', 'Add weekly hours'])
    : pick(['Ajouter une absence', 'Add absence']);
  const edit = pick(['Modifier', 'Edit']);
  const remove = pick(['Supprimer', 'Delete']);
  const dismiss = () => {
    if (!change.isPending) {
      setDeleting(null);
      change.reset();
    }
  };
  return (
    <>
      {editable ? <Button iconLeft={hours ? 'calendarPlus' : 'calendarMinus'} title={add} onPress={() => setForm('new')} /> : null}
      <QueryState query={query} layout="schedule">
        {rows =>
          rows.length ? (
            [...rows]
              .sort((a, b) =>
                'dayOfWeek' in a && 'dayOfWeek' in b
                  ? weekOrder(a) - weekOrder(b)
                  : 'dateFrom' in a && 'dateFrom' in b
                    ? a.dateFrom.localeCompare(b.dateFrom)
                    : 0,
              )
              .map(row => {
                const period = 'dayOfWeek' in row;
                const title = period
                  ? pick(dayLabel(row.dayOfWeek))
                  : [...new Set([row.dateFrom, row.dateTo])].map(birthDateLabel).join(' – ');
                const time = period
                  ? slotLabel(row.startTime) + ' – ' + slotLabel(row.endTime)
                  : row.allDay
                    ? pick(['Toute la journée', 'All day'])
                    : [row.timeFrom, row.timeTo].map(value => (value ? slotLabel(value) : '—')).join(' – ');
                const name = title + ' · ' + time;
                const dates = period
                  ? [
                      row.effectiveFrom && pick(['Dès le ', 'From ']) + birthDateLabel(row.effectiveFrom),
                      row.effectiveTo && pick(['jusqu’au ', 'until ']) + birthDateLabel(row.effectiveTo),
                    ]
                      .filter(Boolean)
                      .join(' ')
                  : '';
                return (
                  <Card key={row.id} style={styles.compact} reveal={false}>
                    <View style={styles.head}>
                      <View style={styles.flex}>
                        <ThemedText variant="title">{title}</ThemedText>
                        <ThemedText color="primaryStrong" weight="semibold">
                          {time}
                        </ThemedText>
                      </View>
                      {editable ? (
                        <View style={styles.filterRow}>
                          <IconButton
                            icon="edit"
                            variant="soft"
                            color="primaryStrong"
                            accessibilityLabel={edit + ' · ' + name}
                            onPress={() => setForm(row)}
                          />
                          <IconButton
                            icon="trash"
                            color="danger"
                            variant="soft"
                            accessibilityLabel={remove + ' · ' + name}
                            onPress={() => setDeleting({ id: row.id, name })}
                          />
                        </View>
                      ) : null}
                    </View>
                    {period ? (
                      <View style={styles.compact}>
                        {row.modes.length ? (
                          <MetaText variant="label" glyphSize={iconSize.md} iconColor="primaryStrong" icon="stethoscope">
                            {row.modes.map(mode => pick(modes[mode])).join(' · ')}
                          </MetaText>
                        ) : null}
                        {dates ? (
                          <MetaText variant="label" glyphSize={iconSize.md} iconColor="primaryStrong" icon="calendar">
                            {dates}
                          </MetaText>
                        ) : null}
                        {row.siteId ? (
                          <MetaText icon="building">{pick(['Site spécifique', 'Specific site'])}</MetaText>
                        ) : null}
                      </View>
                    ) : null}
                  </Card>
                );
              })
          ) : (
            <EmptyState
              icon={hours ? 'clock' : 'calendar'}
              title={
                hours
                  ? pick(['Aucune présence définie', 'No weekly hours'])
                  : pick(['Aucune absence prévue', 'No planned absences'])
              }
              message={
                hours
                  ? pick([
                      'Sans présence, aucun créneau ne peut être réservé.',
                      'No time can be booked until weekly hours are set.',
                    ])
                  : undefined
              }
            />
          )
        }
      </QueryState>
      {editable && form ? (
        <Editor
          scope={scope}
          entry={form === 'new' ? undefined : form}
          hours={hours}
          title={
            form === 'new'
              ? add
              : hours
                ? pick(['Modifier la présence', 'Edit weekly hours'])
                : pick(['Modifier l’absence', 'Edit absence'])
          }
          onClose={() => setForm(null)}
        />
      ) : null}
      {editable && deleting ? (
        <Sheet
          visible
          onClose={dismiss}
          title={
            hours
              ? pick(['Supprimer la présence ?', 'Delete weekly hours?'])
              : pick(['Supprimer l’absence ?', 'Delete absence?'])
          }
          closeLabel={t('common.close')}
        >
          <ThemedText weight="bold">{deleting.name}</ThemedText>
          <Banner
            tone="warning"
            message={pick(['Cette action est définitive.', 'This action cannot be undone.'])}
          />
          <ChangeError change={change} />
          <Button
            title={t('common.cancel')}
            variant="secondary"
            disabled={change.isPending}
            onPress={dismiss}
          />
          <Button
            variant="destructive"
            title={pick(['Confirmer la suppression', 'Confirm delete'])}
            disabled={!online}
            loading={change.isPending}
            onPress={() =>
              change.mutate(
                { kind: hours ? 'deletePeriod' : 'deleteAbsence', id: deleting.id },
                saveFeedback(() => setDeleting(null)),
              )
            }
          />
        </Sheet>
      ) : null}
    </>
  );
}

function Services({ scope, editable }: PanelProps) {
  const { pick, lang, t } = useLocale();
  const [search, setSearch] = useState('');
  const styles = useVisitStyles();
  const services = useAssociationServices(scope);
  const change = useScheduleChange(scope);
  const online = useIsOnline();
  const name = (row: { nameFr: string; nameEn: string }) => (lang === 'en' ? row.nameEn : row.nameFr);
  const locked = !online || change.isPending || services.isFetching || services.isError;
  return (
    <>
      <ChangeError change={change} />
      <QueryState query={services} layout="choices">
        {rows => {
          const available = editable ? rows : rows.filter(row => row.assigned);
          const labelFor = (row: (typeof rows)[number]) =>
            [name(row), row.family && name(row.family)].filter(Boolean).join(' · ');
          const shown = available.filter(row =>
            labelFor(row).toLowerCase().includes(search.trim().toLowerCase()),
          );
          return (
            <>
              {available.length > 5 || search ? (
                <TextField
                  leftIcon="search"
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('common.search')}
                  accessibilityLabel={t('common.search')}
                />
              ) : null}
              {change.isPending ? <MetaText icon="clock">{t('common.loading')}</MetaText> : null}
              {shown.length ? (
                <Card style={styles.compact}>
                  {shown.map(row => {
                    const label = labelFor(row);
                    return editable ? (
                      <Checkbox
                        key={row.id}
                        label={label}
                        disabled={locked}
                        checked={row.assigned}
                        onChange={assign => {
                          if (!locked)
                            change.mutate({ kind: assign ? 'assignService' : 'removeService', id: row.id });
                        }}
                      />
                    ) : (
                      <MetaText key={row.id} icon="stethoscope">
                        {label}
                      </MetaText>
                    );
                  })}
                </Card>
              ) : (
                <EmptyState
                  icon="stethoscope"
                  title={search ? t('common.noResults') : pick(['Aucun service', 'No services'])}
                />
              )}
            </>
          );
        }}
      </QueryState>
    </>
  );
}

type Tab = 'periods' | 'absences' | 'services';
export function AssociationSchedule({
  scope,
  canEditCalendar,
  canConfigureServices,
}: {
  scope: Scope;
  canEditCalendar: boolean;
  canConfigureServices: boolean;
}) {
  const { pick, t } = useLocale();
  const [tab, setTab] = useState<Tab>('periods');
  const editable = tab === 'services' ? canConfigureServices : canEditCalendar;

  return (
    <>
      <Segmented<Tab>
        size="responsive"
        accessibilityLabel={t('mobile.titleSchedule')}
        value={tab}
        onChange={setTab}
        options={[
          { key: 'periods', icon: 'clock', label: pick(['Présences', 'Hours']) },
          { key: 'absences', icon: 'calendarMinus', label: 'Absences' },
          { key: 'services', icon: 'stethoscope', label: 'Services' },
        ]}
      />
      {editable ? null : (
        <Banner
          tone="info"
          message={pick([
            'Lecture seule. Demandez au centre l’autorisation de modifier.',
            'View only. Ask your centre for permission to make changes.',
          ])}
        />
      )}
      {tab === 'services' ? (
        <Services scope={scope} editable={editable} />
      ) : (
        <CalendarEntries key={scope.associationId + tab + editable} scope={scope} editable={editable} hours={tab === 'periods'} />
      )}
    </>
  );
}

/** The full permission matrix, including the front desk, for centre administrators. */
export function AssociationRights({ scope }: { scope: Scope }) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  const rights = useAssociationRights(scope);
  const change = useScheduleChange(scope);
  const online = useIsOnline();
  const [draft, setDraft] = useState<Rights>({});
  const changes: Rights = {};
  for (const key of associationRights)
    if (draft[key] !== undefined && draft[key] !== rights.data?.[key]) changes[key] = draft[key];
  const dirty = Object.keys(changes).length > 0;
  return (
    <QueryState query={rights} layout="schedule">
      {data => (
        <View style={styles.compact}>
          <ThemedText variant="title">{pick(['Autorisations', 'Permissions'])}</ThemedText>
          {associationRights.map(key =>
            data[key] === undefined ? null : (
              <Checkbox
                key={key}
                label={pick(permissionLabels[key])}
                checked={draft[key] ?? data[key] ?? false}
                onChange={value => {
                  if (change.isPending) return;
                  change.reset();
                  setDraft(current => ({ ...current, [key]: value }));
                }}
              />
            ),
          )}
          <ChangeError change={change} />
          {change.isSuccess ? (
            <Banner tone="success" message={pick(['Autorisations enregistrées', 'Permissions saved'])} />
          ) : null}
          <Button
            title={pick(['Enregistrer les autorisations', 'Save permissions'])}
            disabled={!dirty || !online}
            loading={change.isPending}
            onPress={() => {
              if (dirty && !change.isPending)
                change.mutate({ kind: 'rights', changes }, saveFeedback(() => setDraft({})));
            }}
          />
        </View>
      )}
    </QueryState>
  );
}

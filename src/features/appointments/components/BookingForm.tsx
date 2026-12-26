import { useEffect, useRef, useState } from 'react';
import { Keyboard, View, useWindowDimensions } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { makeStyles } from '@/theme';
import { IconTile } from '@/components/IconTile';
import { InfoRow } from '@/components/InfoRow';
import { ProgressBar } from '@/components/ProgressBar';
import { QueryState } from '@/components/QueryState';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { GlassSurface } from '@/components/GlassSurface';
import { PickerField } from '@/components/PickerField';
import { Sheet } from '@/components/Sheet';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useSearchVisits, normalizeSearch } from '@/features/dashboard/clinicalSearch';
import { OptionList, Select } from '@/components/Select';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useIsOnline } from '@/hooks/useIsOnline';
import { useAccount } from '@/features/invitations/managementHooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { birthDateLabel } from '@/utils/dateOfBirth';

import { bookingErrorLabel, isSlotConflict } from '../bookingError';
import type { Center, Mode, Slot, Write } from '../api/providerService';
import { uuid } from '../api/providerService';
import { useCenterPatients, useSaveVisit, useServices, useSlots } from '../providerHooks';
import { AvailableTimes, SelectedTime } from './TimeGroups';
import { PaymentTimingField } from './PaymentTimingField';
import { modes, slotLabel, paymentTimings, statuses, today, useVisitStyles, VisitDate, VisitFacts } from './VisitFacts';

const useBookingStyles = makeStyles(theme => ({
  footer: { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm },
  glass: { overflow: 'hidden', borderRadius: theme.radius.xl, padding: theme.spacing.sm },
  step: { gap: theme.spacing.md, paddingHorizontal: theme.spacing.xs },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: theme.control.iconButton,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexGrow: 1,
    flexBasis: '46%',
    maxWidth: '100%',
  },
  chosen: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  choiceText: { flexShrink: 1 },
  pressed: { opacity: theme.opacity.pressed },
}));
const modeIcons = { f2f: 'medicalHome', tel: 'video', dom: 'home' } as const;

function PatientPicker({
  center,
  value,
  name,
  onChange,
}: {
  center: string;
  value: string;
  name?: string;
  onChange: (id: string, name?: string) => void;
}) {
  const { pick, t } = useLocale();
  const [open, setOpen] = useState(false);
  const recent = useSearchVisits(center);
  const [manual, setManual] = useState(Boolean(value && !name));
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim());
  // Only centre administrators may read the directory. Other doctors pick
  // from the patients of their own visits.
  const accountQuery = useAccount();
  const account = accountQuery.isError ? undefined : accountQuery.data;
  const directory = useCenterPatients(center, account?.admin ? account.id : undefined, term);
  const admin = !!account?.admin;
  const results = admin ? directory : recent;
  const loading = admin ? directory.isPending || term !== search.trim() : recent.isPending;
  const failed = results.isError;
  const patients = new Map<string, string>();
  if (admin && !loading) {
    for (const page of directory.data?.pages ?? [])
      for (const item of page.items) patients.set(item.id, item.name);
  }
  for (const page of admin ? [] : (recent.data?.pages ?? [])) {
    for (const item of page.items) {
      if (!item.familyMemberId && !item.familyMemberName && item.patientName !== '—')
        patients.set(item.patientId, item.patientName);
    }
  }
  const query = normalizeSearch(search.trim());
  const options = Array.from(patients, ([id, label]) => ({
    value: id,
    label: label + ' · …' + id.slice(-6),
    title: label,
    detail: 'ID · …' + id.slice(-6),
    leading: <Avatar name={label} size={36} tone="muted" />,
  })).filter(row => admin || normalizeSearch(row.label).includes(query));
  const hasMore = results.hasNextPage && !failed;
  const { fetchNextPage, isFetching } = results;
  const loadMore = () => {
    if (open && hasMore && !isFetching && search.trim() === term)
      void fetchNextPage({ cancelRefetch: false });
  };
  // A page of duplicate visits or a filtered-out page cannot trigger a scroll event.
  useEffect(() => {
    if (open && hasMore && !isFetching && options.length < 6 && search.trim() === term)
      void fetchNextPage({ cancelRefetch: false });
  }, [open, hasMore, isFetching, fetchNextPage, options.length, results.data, search, term]);
  const label = pick(['Patients du centre', 'Centre patients']);
  const close = () => {
    setOpen(false);
    setSearch('');
  };
  const showList = admin || loading || failed || patients.size > 0 || recent.hasNextPage || Boolean(name);
  const pending = (
    <ThemedText color="textMuted" accessibilityLiveRegion="polite">
      {t('common.loading')}
    </ThemedText>
  );
  return (
    <>
      {!manual && showList ? (
        <>
          <PickerField
            label={label}
            display={name ? name + ' · …' + value.slice(-6) : ''}
            placeholder={pick(['Choisir un patient', 'Choose patient'])}
            leading={<Icon name="user" color="textMuted" />}
            icon="chevronDown"
            expanded={open}
            onOpen={() => setOpen(true)}
          />
          <Sheet listBody visible={open} title={label} closeLabel={t('common.close')} onClose={close}>
            <TextField
              accessibilityLabel={pick(['Rechercher un patient', 'Search patients'])}
              placeholder={
                admin
                  ? pick(['Nom ou téléphone', 'Name or phone'])
                  : pick(['Nom ou fin d’identifiant', 'Name or last ID digits'])
              }
              value={search}
              onChangeText={setSearch}
              maxLength={100}
              leftIcon="search"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {loading ? (
              pending
            ) : (
              <OptionList
                options={options}
                searchable={false}
                filter
                isSelected={id => id === value}
                onToggle={id => {
                  onChange(id, patients.get(id));
                  close();
                }}
                onEndReached={loadMore}
                listFooter={
                  failed ? (
                    <Button
                      title={t('common.retry')}
                      iconLeft="refresh"
                      variant="secondary"
                      onPress={() =>
                        void (results.isFetchNextPageError ? fetchNextPage() : results.refetch())
                      }
                    />
                  ) : hasMore && isFetching ? (
                    pending
                  ) : null
                }
              />
            )}
          </Sheet>
        </>
      ) : (
        <TextField
          label={pick(['Identifiant patient du centre', 'Centre patient ID'])}
          helper={pick([
            'Utilisez l’identifiant fourni par le centre.',
            'Use the patient ID supplied by the centre.',
          ])}
          value={value}
          onChangeText={id => {
            setManual(true);
            onChange(id.trim().toLowerCase());
          }}
          error={value && !uuid(value) ? pick(['Identifiant invalide', 'Invalid patient ID']) : null}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          leftIcon="idCard"
        />
      )}
      {showList ? (
        <Button
          variant="ghost"
          size="compact"
          iconLeft={manual ? 'users' : 'idCard'}
          title={
            manual
              ? pick(['Choisir dans la liste', 'Select from list'])
              : pick(['Saisir l’identifiant patient', 'Enter patient ID'])
          }
          onPress={() => {
            setManual(!manual);
            onChange('');
          }}
        />
      ) : null}
    </>
  );
}

interface Props {
  center: Center;
  initialDate: string;
  onDone: (date: string) => void;
  onClose: () => void;
}
export function BookingForm({ center, initialDate, onDone, onClose }: Props) {
  const { t, pick } = useLocale();
  const styles = useVisitStyles();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const { width, height, fontScale } = useWindowDimensions();
  const readable = width / Math.max(1, fontScale);
  const sticky = height >= 600 && fontScale <= 1.4 && readable >= 340;
  const title = pick(['Prendre rendez-vous', 'Book visit']);
  const online = useIsOnline();
  const [patient, setPatient] = useState('');
  const [name, setName] = useState<string>();
  const [service, setService] = useState('');
  const [mode, setMode] = useState<Mode | null>(null);
  const [date, setDate] = useState(() => (initialDate < today() ? today() : initialDate));
  const [choice, chooseSlot] = useState<Slot>();
  const time = choice?.time ?? '';
  const sending = useRef(false);
  const style = useBookingStyles();
  const [payment, setPayment] = useState<'pre' | 'post' | 'none'>('none');
  const [notes, setNotes] = useState('');
  const [stage, setStage] = useState<'details' | 'time' | 'review'>('details');
  const review = stage === 'review';
  const steps = 3;
  const step = review ? steps : stage === 'time' ? 2 : 1;
  const progress = Math.round((step / steps) * 100);
  const heading = review
    ? pick(['Vérifier le rendez-vous', 'Review appointment'])
    : stage === 'time'
      ? pick(['Date et heure', 'Date and time'])
      : pick(['Patient et consultation', 'Patient and consultation']);
  const catalog = useServices(center.centerId);
  const slots = useSlots(center.centerId, date, service);
  const save = useSaveVisit(center.centerId);
  const selected = catalog.data?.services.find(row => row.id === service);
  const openSlots = (slots.data ?? []).filter(
    row => !row.associationId || row.associationId === center.associationId,
  );
  const slot = openSlots.find(
    row => row.time === time && row.extra === choice?.extra && row.associationId === choice?.associationId,
  );
  useEffect(() => {
    Keyboard.dismiss();
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [stage, save.data]);
  const chooseTime = (value: string) => {
    save.reset();
    chooseSlot(openSlots.find(row => row.time === value));
  };
  const overbooking = pick(['Surréservation', 'Overbooking']);
  const duration = selected?.minutes;
  const detailsValid = Boolean(
    uuid(patient) && selected && mode && catalog.data?.modes.includes(mode) && duration && !catalog.isError,
  );
  const valid = detailsValid && slot && !slots.isError && date >= today();
  // A successful write removes its own slot during cache invalidation.
  // Only evaluate availability once the read settles and before submission.
  const timeUnavailable = choice && !slot && !slots.isFetching && !slots.isError && !save.isPending && !save.isError;
  const savedLabel = pick(['Rendez-vous enregistré', 'Appointment saved']);
  const failedQuery =
    catalog.isError && catalog.data
      ? catalog
      : stage !== 'details' && slots.isError && slots.data
        ? slots
        : undefined;
  const submit = () => {
    if (stage === 'details') {
      if (detailsValid) setStage('time');
      return;
    }
    if (
      sending.current ||
      !valid ||
      !mode ||
      !selected ||
      !duration ||
      !slot ||
      save.isPending ||
      !online ||
      slots.isFetching
    )
      return;
    if (!review) {
      void slots.refetch();
      setStage('review');
      return;
    }
    const timing = {
      appointmentDate: date,
      startTime: time,
      durationMinutes: duration,
      consultationMode: mode,
    };
    const write: Write = {
      kind: 'book',
      patientId: patient,
      serviceId: service,
      timing,
      amount: selected.price ?? undefined,
      associationId: slot.associationId,
      isOverbooked: slot.extra,
      paymentTiming: payment === 'none' ? undefined : payment,
      notes,
    };
    sending.current = true;
    save.mutate(write, {
      onSuccess: saved => {
        showToast({ tone: 'success', title: savedLabel, message: pick(statuses[saved.status].label) });
        onDone(saved.appointmentDate);
      },
      onError: error => {
        sending.current = false;
        if (isSlotConflict(error)) {
          chooseSlot(undefined);
          setStage('time');
        }
      },
    });
  };
  if (save.data)
    return (
      <AppShellScreen title={title} onBack={() => onDone(save.data.appointmentDate)}>
        <Banner tone="success" message={savedLabel} />
        <VisitFacts
          centerName={center.centerName}
          visit={{
            ...save.data,
            patientName:
              save.data.patientName === '—' ? name || 'ID · …' + patient.slice(-6) : save.data.patientName,
            serviceName:
              save.data.serviceName ||
              (!save.data.serviceId || save.data.serviceId === service ? selected?.name : undefined),
          }}
        />
      </AppShellScreen>
    );
  const patientLabel = [name, '…' + patient.slice(-6)].filter(Boolean).join(' · ');
  const choose = pick(['Sélectionner', 'Select']);
  const price = selected?.price != null ? selected.price + ' ' + selected.currency : '';
  const back = () => {
    if (save.isPending) return;
    save.reset();
    if (review) setStage('time');
    else if (stage === 'time') setStage('details');
    else onClose();
  };
  const actions = (
    <View style={readable < 340 ? styles.compact : styles.filterRow}>
      <Button
        variant="ghost"
        fullWidth={false}
        size="compact"
        disabled={save.isPending}
        title={step > 1 ? t('common.back') : t('common.cancel')}
        onPress={back}
      />
      <View style={readable >= 340 && styles.flex}>
        {save.isError && !isSlotConflict(save.error) ? (
          <Button
            title={pick(['Vérifier le planning', 'Check schedule'])}
            iconLeft="calendar"
            onPress={() => onDone(date)}
          />
        ) : (
          <Button
            title={
              review
                ? pick(['Réserver', 'Book appointment'])
                : stage === 'details'
                  ? t('common.continue')
                  : pick(['Vérifier', 'Review appointment'])
            }
            iconRight={review ? 'checkCircle' : 'arrowRight'}
            disabled={!online || (stage === 'details' ? !detailsValid : !valid || slots.isFetching)}
            loading={save.isPending || (review && slots.isFetching)}
            onPress={submit}
          />
        )}
      </View>
    </View>
  );
  return (
    <AppShellScreen
      title={title}
      onBack={back}
      scrollRef={scrollRef}
      footer={
        sticky ? (
          <View style={style.footer}>
            <GlassSurface style={style.glass}>{actions}</GlassSurface>
          </View>
        ) : null
      }
    >
      <View style={styles.form}>
        <View style={style.step}>
          <View style={styles.identity}>
            <IconTile icon={step === 1 ? 'user' : review ? 'clipboard' : 'calendar'} />
            <View style={styles.flex}>
              <ThemedText
                weight="semibold"
                variant="label"
                color="primaryStrong"
                accessibilityLiveRegion="polite"
              >
                {pick(['Étape', 'Step']) + ' ' + step + ' / ' + steps}
              </ThemedText>
              <ThemedText variant="title" accessibilityRole="header">
                {heading}
              </ThemedText>
            </View>
          </View>
          <ProgressBar height={4} pct={progress} accessibilityLabel={heading} />
        </View>
        {save.isError && isSlotConflict(save.error) ? (
          <Banner message={pick(bookingErrorLabel(save.error))} />
        ) : null}
        <Card style={styles.controls}>
          <View style={styles.summary}>
            <IconTile icon="medicalHome" size={40} />
            <View style={styles.flex}>
              <ThemedText weight="semibold">{center.centerName}</ThemedText>
              {stage === 'time' ? (
                <ThemedText variant="label" color="textBody">
                  {[patientLabel, selected?.name, mode && pick(modes[mode]), duration && duration + ' min']
                    .filter(Boolean)
                    .join(' · ')}
                </ThemedText>
              ) : null}
            </View>
          </View>
          {review ? (
            <View style={styles.compact}>
              <InfoRow icon="idCard" label="Patient" value={patientLabel} />
              <InfoRow
                icon="stethoscope"
                label="Service"
                value={[selected?.name, mode && pick(modes[mode]), price].filter(Boolean).join(' · ')}
              />
              <InfoRow
                icon="calendar"
                label={pick(['Date et heure', 'Date and time'])}
                value={[birthDateLabel(date), slotLabel(time), duration + ' min', choice?.extra && overbooking]
                  .filter(Boolean)
                  .join(' · ')}
              />
              <InfoRow
                icon="cash"
                label={pick(['Moment du paiement', 'Payment timing'])}
                value={pick(paymentTimings[payment])}
                last={!notes.trim()}
              />
              {notes.trim() ? <InfoRow icon="fileText" label="Notes" value={notes.trim()} last /> : null}
              {timeUnavailable && !failedQuery ? (
                <Banner message={pick(['Choisissez un autre créneau.', 'Select another time.'])} />
              ) : null}
            </View>
          ) : (
            <>
              {stage === 'details' ? (
                <PatientPicker
                  center={center.centerId}
                  value={patient}
                  name={name}
                  onChange={(id, label) => {
                    setPatient(id);
                    setName(label);
                  }}
                />
              ) : null}
              <QueryState query={catalog}>
                {data =>
                  !data.services.length || !data.modes.length ? (
                    <Banner
                      tone="info"
                      message={pick(['Aucun service disponible.', 'No services available.'])}
                    />
                  ) : (
                    <>
                      {stage === 'details' ? (
                        <>
                          <Select
                            label="Service"
                            placeholder={choose}
                            highlightSelection
                            leading={<Icon name="stethoscope" color="textMuted" />}
                            searchable={data.services.length > 5}
                            value={service}
                            options={data.services.map(s => ({
                              label: s.name + ' · ' + s.minutes + ' min',
                              title: s.name,
                              detail: [s.minutes + ' min', s.price != null ? s.price + ' ' + s.currency : '']
                                .filter(Boolean)
                                .join(' · '),
                              value: s.id,
                              leading: <IconTile icon="stethoscope" size={36} />,
                            }))}
                            onChange={id => {
                              setService(id);
                              chooseTime('');
                            }}
                          />
                          {price ? (
                            <ThemedText weight="semibold" color="primaryStrong">
                              {price}
                            </ThemedText>
                          ) : null}
                          <ThemedText variant="label" weight="semibold">
                            {pick(['Type de consultation', 'Consultation type'])}
                          </ThemedText>
                          <View style={styles.wrap}>
                            {data.modes.map(m => (
                              <PressableScale
                                key={m}
                                accessibilityRole="button"
                                accessibilityState={{ selected: m === mode }}
                                accessibilityLabel={pick(modes[m])}
                                style={({ pressed }) => [
                                  style.choice,
                                  m === mode && style.chosen,
                                  pressed && style.pressed,
                                ]}
                                onPress={() => setMode(m)}
                              >
                                <Icon
                                  name={modeIcons[m]}
                                  color={m === mode ? 'primaryStrong' : 'textMuted'}
                                />
                                <ThemedText
                                  style={style.choiceText}
                                  variant="label"
                                  weight="semibold"
                                  color={m === mode ? 'primaryStrong' : 'textBody'}
                                >
                                  {pick(modes[m])}
                                </ThemedText>
                                {m === mode ? (
                                  <Icon name="checkCircle" color="primaryStrong" size={16} />
                                ) : null}
                              </PressableScale>
                            ))}
                          </View>
                        </>
                      ) : null}
                      {stage === 'time' ? (
                        <>
                          <VisitDate
                            future
                            date={date}
                            onChange={next => {
                              setDate(next);
                              chooseTime('');
                            }}
                          />
                          {timeUnavailable ? (
                            <Banner
                              message={pick(['Choisissez un autre créneau.', 'Select another time.'])}
                            />
                          ) : null}
                          {selected ? (
                            <AvailableTimes
                              query={slots}
                              date={date}
                              inset
                              available={openSlots}
                              selected={slot ? time : ''}
                              onSelect={chooseTime}
                            />
                          ) : null}
                          {slot ? <SelectedTime date={date} time={time} /> : null}
                          <PaymentTimingField value={payment} onChange={setPayment} />
                          <TextField
                            label="Notes"
                            helper={pick([
                              'Visibles par le personnel du centre.',
                              'Visible to centre staff.',
                            ])}
                            multiline
                            spellCheck={false}
                            maxLength={2000}
                            value={notes}
                            onChangeText={setNotes}
                            autoCorrect={false}
                          />
                        </>
                      ) : null}
                    </>
                  )
                }
              </QueryState>
            </>
          )}
        </Card>
        {failedQuery && !save.isPending ? (
          <ErrorState
            error={failedQuery.error}
            retrying={failedQuery.isFetching}
            onRetry={() => void failedQuery.refetch()}
          />
        ) : null}
        <Banner
          message={
            !online
              ? t('errors.offlineBanner')
              : save.isError && !isSlotConflict(save.error)
                ? pick(bookingErrorLabel(save.error))
                : null
          }
        />
        {!sticky ? actions : null}
      </View>
    </AppShellScreen>
  );
}

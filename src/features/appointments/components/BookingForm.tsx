import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { BackHandler, FlatList, Keyboard, View, useWindowDimensions } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { Avatar } from '@/components/Avatar';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { ErrorState } from '@/components/ErrorState';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { QueryState } from '@/components/QueryState';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useSearchVisits, normalizeSearch } from '@/features/dashboard/clinicalSearch';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { shortBirthDate } from '@/utils/dateOfBirth';
import { useLocale } from '@/core/i18n/useLocale';
import { hapticError, hapticSelection, hapticSuccess, hapticWarning } from '@/utils/haptics';
import { useIsOnline } from '@/hooks/useIsOnline';
import { useAccount } from '@/features/invitations/managementHooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

import { bookingErrorLabel, isSlotConflict } from '../bookingError';
import type { Center, Mode, Slot, Write } from '../api/providerService';
import { uuid } from '../api/providerService';
import { useCenterPatients, useSaveVisit, useServices, useSlots } from '../providerHooks';
import { AvailableTimes } from './TimeGroups';
import { PaymentTimingField } from './PaymentTimingField';
import { modes, statuses, today, useVisitStyles, VisitFacts } from './VisitFacts';

import {
  BookingHeader,
  BookingDays,
  BookingSummary,
  ChoiceCard,
  serviceIcon,
  useBookingStyles,
} from './BookingLayout';

const fullFlow = ['patient', 'service', 'mode', 'time', 'review'] as const;
const singleModeFlow = ['patient', 'service', 'time', 'review'] as const;
type Stage = (typeof fullFlow)[number];
const questions = {
  patient: ['Pour qui est ce rendez-vous ?', 'Who is this appointment for?'],
  service: ['Quel est le motif de la visite ?', 'What’s the visit for?'],
  mode: ['Quel type de consultation ?', 'How will the consultation take place?'],
  time: ['Choisissez une date et une heure', 'Choose a date and time'],
  review: ['Vérifiez les informations', 'Check your details'],
} as const;
const modeIcons = { f2f: 'medicalHome', tel: 'video', dom: 'home' } as const;

function PatientPicker({
  heading,
  ready,
  onNext,
  center,
  value,
  name,
  onChange,
}: {
  heading: ReactNode;
  ready: boolean;
  onNext: () => void;
  center: string;
  value: string;
  name?: string;
  onChange: (id: string, name?: string) => void;
}) {
  const { pick, t, lang } = useLocale();
  const s = useBookingStyles();
  const styles = useVisitStyles();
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
  const patients = new Map<string, { name: string; dateOfBirth?: string }>();
  if (admin && !loading) {
    for (const page of directory.data?.pages ?? [])
      for (const item of page.items) patients.set(item.id, item);
  }
  for (const page of admin ? [] : (recent.data?.pages ?? [])) {
    for (const item of page.items) {
      if (!item.familyMemberId && !item.familyMemberName && item.patientName !== '—')
        patients.set(item.patientId, {
          name: item.patientName,
          dateOfBirth: item.patientDateOfBirth ?? patients.get(item.patientId)?.dateOfBirth,
        });
    }
  }
  const query = normalizeSearch(search.trim());
  const options = Array.from(patients, ([id, { name: label, dateOfBirth }]) => ({
    value: id,
    label: label + ' · …' + id.slice(-6),
    title: label,
    dateOfBirth,
  })).filter(row => admin || normalizeSearch(row.label).includes(query));
  const hasMore = results.hasNextPage && !failed;
  const { fetchNextPage, isFetching } = results;
  const loadMore = () => {
    if (!manual && hasMore && !isFetching && search.trim() === term)
      void fetchNextPage({ cancelRefetch: false });
  };
  // A page of duplicate visits or a filtered-out page cannot trigger a scroll event.
  useEffect(() => {
    if (!manual && hasMore && !isFetching && options.length < 6 && search.trim() === term)
      void fetchNextPage({ cancelRefetch: false });
  }, [manual, hasMore, isFetching, fetchNextPage, options.length, results.data, search, term]);

  const showList = admin || loading || failed || patients.size > 0 || recent.hasNextPage || Boolean(name);
  const listing = !manual && showList;
  const searchLabel = pick(['Rechercher un patient', 'Search patients']);
  return (
    <FlatList
      style={s.list}
      contentContainerStyle={s.content}
      data={listing && !loading ? options : []}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={item => item.value}
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        <View style={styles.controls}>
          {heading}
          {showList ? (
            <View style={s.patientHeading}>
              <ThemedText style={styles.flex} variant="title">{pick(['Patients du centre', 'Centre patients'])}</ThemedText>
              <Button
                style={s.patientToggle}
                variant="secondary"
                size="compact"
                fullWidth={false}
                iconLeft={manual ? 'users' : 'idCard'}
                title={
                  manual
                    ? pick(['Choisir dans la liste', 'Select from list'])
                    : pick(['Saisir l’identifiant patient', 'Enter patient ID'])
                }
                onPress={() => {
                  setManual(!manual);
                  setSearch('');
                  onChange('');
                }}
              />
            </View>
          ) : null}
          {listing ? (
            <TextField
              accessibilityLabel={searchLabel}
              placeholder={searchLabel}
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
          ) : (
            <>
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

              <Button
                title={t('common.continue')}
                iconRight="arrowRight"
                disabled={!ready || !uuid(value)}
                onPress={onNext}
              />
            </>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <ChoiceCard
          title={item.title}
          detail={shortBirthDate(item.dateOfBirth, lang)}
          selected={item.value === value}
          leading={<Avatar name={item.title} size={40} tone="muted" />}
          onPress={() => {
            if (item.value !== value) void hapticSelection();
            onChange(item.value, item.title);
            onNext();
          }}
        />
      )}
      ListFooterComponent={
        listing && failed ? (
          <Button
            title={t('common.retry')}
            variant="secondary"
            onPress={() => void (results.isFetchNextPageError ? fetchNextPage() : results.refetch())}
          />
        ) : listing && loading ? (
          <SkeletonList layout="people" />
        ) : listing && hasMore && isFetching ? (
          <ThemedText accessibilityLiveRegion="polite">{t('common.loading')}</ThemedText>
        ) : listing && !options.length && !hasMore ? (
          <ThemedText color="textMuted">{t('common.noResults')}</ThemedText>
        ) : null
      }
    />
  );
}
interface Props {
  center: Center;
  initialDate: string;
  onDone: (date: string) => void;
  onClose: () => void;
}
export function BookingForm({ center, initialDate, onDone, onClose }: Props) {
  const { pick, t } = useLocale();
  const styles = useVisitStyles();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const { width, height, fontScale } = useWindowDimensions();
  const readable = width / Math.max(1, fontScale);
  const sticky = height >= 600 && fontScale <= 1.4 && readable >= 340;
  const title = pick(['Prendre rendez-vous', 'Book appointment']);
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
  const focused = useIsFocused();
  const [stage, setStage] = useState<Stage>('patient');
  const review = stage === 'review';

  const catalog = useServices(center.centerId);
  const onlyMode = catalog.data?.modes.length === 1 ? catalog.data.modes[0] : undefined;
  const stages: readonly Stage[] = onlyMode && stage !== 'mode' ? singleModeFlow : fullFlow;
  const index = stages.indexOf(stage);
  const [search, setSearch] = useState('');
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

  const pickTime = (value: string) => {
    const next = openSlots.find(row => row.time === value);
    if (!next || slots.isError || !online || date < today()) return;
    save.reset();
    chooseSlot(next);
    void slots.refetch();
    setStage('review');
  };
  const overbooking = pick(['Surréservation', 'Overbooking']);
  const duration = selected?.minutes;
  const patientValid =
    uuid(patient) && !!catalog.data?.services.length && !!catalog.data.modes.length && !catalog.isError;
  const detailsValid = patientValid && !!duration && !!mode && !!catalog.data?.modes.includes(mode);
  const valid = detailsValid && !!slot && !slots.isError && date >= today();
  // A successful write removes its own slot during cache invalidation.
  // Only evaluate availability once the read settles and before submission.
  const timeUnavailable =
    choice && !slot && !slots.isFetching && !slots.isError && !save.isPending && !save.isError;
  const savedLabel = pick(['Rendez-vous enregistré', 'Appointment saved']);
  const failedQuery =
    catalog.isError && catalog.data
      ? catalog
      : index >= stages.indexOf('time') && slots.isError && (slots.data || stage !== 'time')
        ? slots
        : undefined;
  const submit = () => {
    if (!review) return;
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
        void hapticSuccess();
        showToast({ tone: 'success', title: savedLabel, message: pick(statuses[saved.status].label) });
        onDone(saved.appointmentDate);
      },
      onError: error => {
        sending.current = false;
        if (isSlotConflict(error)) {
          chooseSlot(undefined);
          setStage('time');
          void hapticError();
        } else {
          void hapticWarning();
        }
      },
    });
  };
  const { isPending, reset } = save;
  const back = useCallback(() => {
    if (isPending) return;
    reset();
    const previous = stages[index - 1];
    if (previous) setStage(previous);
    else onClose();
  }, [index, stages, isPending, reset, onClose]);
  useEffect(() => {
    if (!focused || save.data || (!index && !save.isPending)) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, [focused, index, save.data, save.isPending, back]);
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
  const ready = !!catalog.data?.services.length && !!catalog.data.modes.length && !catalog.isError && online;
  const patientLabel = [name, '…' + patient.slice(-6)].filter(Boolean).join(' · ');
  const price = selected?.price != null ? selected.price + ' ' + selected.currency : '';
  const header = (
    <BookingHeader title={title} center={center.centerName} back={back} disabled={save.isPending} />
  );
  const uncertain = save.isError && !isSlotConflict(save.error);
  const heading = (
    <>
      {selected && (stage === 'time' || stage === 'mode') ? (
        <View style={[style.wrap, style.context]}>
          <View style={[styles.filterRow, styles.flex]}>
            <Icon name={serviceIcon(selected.name)} color="primaryStrong" />
            <ThemedText style={styles.flex} variant="bodyLg" color="textBody">
              {selected.name}
            </ThemedText>
          </View>
          {mode && stage === 'time' ? (
            <ThemedText variant="label" weight="semibold" color="primaryStrong" style={style.badge}>
              {pick(modes[mode])}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      <ThemedText
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        accessibilityValue={{ min: 1, now: index + 1, max: stages.length }}
        variant={readable < 360 || stage === 'patient' ? 'h2' : 'h1'}
      >
        {pick(questions[stage])}
      </ThemedText>
      <QueryState query={catalog} layout="field">
        {data =>
          !data.services.length || !data.modes.length ? (
            <Banner tone="info" message={pick(['Aucun service disponible.', 'No services available.'])} />
          ) : null
        }
      </QueryState>
      {failedQuery && !save.isPending ? (
        <ErrorState
          error={failedQuery.error}
          retrying={failedQuery.isFetching}
          onRetry={() => void failedQuery.refetch()}
        />
      ) : null}
      <Banner
        message={
          !online ? t('errors.offlineBanner') : save.isError ? pick(bookingErrorLabel(save.error)) : null
        }
      />
      {timeUnavailable && !failedQuery ? (
        <Banner message={pick(['Choisissez un autre créneau.', 'Select another time.'])} />
      ) : null}
    </>
  );
  if (stage === 'patient')
    return (
      <AppShellScreen title={title} header={header} onBack={back} scrollable={false}>
        <PatientPicker
          heading={heading}
          ready={ready}
          center={center.centerId}
          value={patient}
          name={name}
          onChange={(id, label) => {
            setPatient(id);
            setName(label);
          }}
          onNext={() => {
            if (ready) setStage('service');
          }}
        />
      </AppShellScreen>
    );
  if (stage === 'service') {
    const services = catalog.data?.services ?? [];
    const searchable = services.length > 3;
    const term = normalizeSearch(search.trim());
    const label = pick(['Rechercher un service', 'Search services']);
    return (
      <AppShellScreen title={title} header={header} onBack={back} scrollable={false}>
        <FlatList
          style={style.list}
          contentContainerStyle={style.content}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.controls}>
              {heading}
              {searchable ? (
                <TextField
                  accessibilityLabel={label}
                  placeholder={label}
                  value={search}
                  onChangeText={setSearch}
                  leftIcon="search"
                  autoCorrect={false}
                  autoComplete="off"
                  autoCapitalize="none"
                  returnKeyType="search"
                />
              ) : null}
            </View>
          }
          data={searchable ? services.filter(item => normalizeSearch(item.name).includes(term)) : services}
          keyExtractor={item => item.id}
          ListEmptyComponent={
            term ? <ThemedText color="textMuted">{t('common.noResults')}</ThemedText> : null
          }
          renderItem={({ item }) => (
            <ChoiceCard
              title={item.name}
              detail={[item.minutes + ' min', item.price != null ? item.price + ' ' + item.currency : '']
                .filter(Boolean)
                .join(' · ')}
              selected={item.id === service}
              leading={<IconTile size={40} icon={serviceIcon(item.name)} />}
              onPress={() => {
                if (!ready) return;
                if (item.id !== service) {
                  void hapticSelection();
                  chooseSlot(undefined);
                  setMode(onlyMode ?? null);
                } else if (onlyMode) setMode(onlyMode);
                setService(item.id);
                setSearch('');
                setStage(onlyMode ? 'time' : 'mode');
              }}
            />
          )}
        />
      </AppShellScreen>
    );
  }
  const confirm = uncertain ? (
    <Button
      title={pick(['Vérifier le planning', 'Check schedule'])}
      iconLeft="calendar"
      onPress={() => onDone(date)}
    />
  ) : (
    <Button
      style={style.confirm}
      iconLeft="calendarCheck"
      title={pick(['Confirmer le rendez-vous', 'Confirm appointment'])}
      disabled={!valid || !online || slots.isFetching}
      loading={save.isPending || slots.isFetching}
      onPress={submit}
    />
  );
  return (
    <AppShellScreen
      title={title}
      header={header}
      onBack={back}
      scrollRef={scrollRef}
      footer={review && sticky ? <View style={style.footer}>{confirm}</View> : null}
    >
      <View style={[styles.form, review && styles.controls]}>
        {heading}
        {stage === 'mode'
          ? catalog.data?.modes.map(item => (
              <ChoiceCard
                key={item}
                title={pick(modes[item])}
                leading={<IconTile icon={modeIcons[item]} size={40} />}
                selected={mode === item}
                onPress={() => {
                  if (!ready) return;
                  if (mode !== item) void hapticSelection();
                  setMode(item);
                  setStage('time');
                }}
              />
            ))
          : null}
        {stage === 'time' ? (
          <>
            <BookingDays
              date={date}
              onChange={next => {
                save.reset();
                setDate(next);
                chooseSlot(undefined);
              }}
            />
            {selected ? (
              <AvailableTimes
                query={slots}
                date={date}
                booking
                available={openSlots}
                selected={slot ? time : ''}
                onSelect={pickTime}
              />
            ) : null}
          </>
        ) : null}
        {review ? (
          <>
            <BookingSummary
              service={[selected?.name, price].filter(Boolean).join(' · ')}
              mode={mode ? pick(modes[mode]) : ''}
              date={date}
              time={[time, duration && duration + ' min', choice?.extra && overbooking]
                .filter(Boolean)
                .join(' · ')}
              patient={patientLabel}
              name={name}
              disabled={save.isPending || uncertain}
              change={back}
            />
            <TextField
              label={pick(['Notes pour le centre (facultatif)', 'Notes for the centre (optional)'])}
              placeholder={pick(['Ajouter une note ou une description', 'Add notes or a description'])}
              multiline
              spellCheck={false}
              maxLength={2000}
              value={notes}
              onChangeText={setNotes}
              autoCorrect={false}
              editable={!save.isPending && !uncertain}
            />
            <PaymentTimingField
              value={payment}
              onChange={setPayment}
              disabled={save.isPending || uncertain}
            />
            {!sticky ? confirm : null}
          </>
        ) : null}
      </View>
    </AppShellScreen>
  );
}

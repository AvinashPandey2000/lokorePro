import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { MetaText } from '@/components/MetaText';
import { PressableScale } from '@/components/PressableScale';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { hapticError, hapticSuccess } from '@/utils/haptics';
import { useIsOnline } from '@/hooks/useIsOnline';
import { avatarSize, iconSize, makeStyles } from '@/theme';
import { birthDateLabel } from '@/utils/dateOfBirth';

import type { Center, Mode, Visit } from '../api/providerService';
import { bookingErrorLabel } from '../bookingError';
import { useSaveVisit, useServices, useSlots } from '../providerHooks';
import { AvailableTimes, SelectedTime } from './TimeGroups';
import { AgendaDay } from './AgendaDay';
import { modes, slotLabel, statuses, today, useVisitStyles, VisitFacts } from './VisitFacts';

const icons = { f2f: 'mapPin', dom: 'home', tel: 'video' } as const;
const useStyles = makeStyles(theme => ({
  body: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  hero: {
    backgroundColor: theme.colors.brandDeep,
    borderColor: theme.colors.brandDeep,
    gap: theme.spacing.md,
  },
  stack: { gap: theme.spacing.xs, flex: 1, minWidth: 0 },
  current: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.onBrandSurfaceSelected,
    paddingTop: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  mode: { flexGrow: 1, flexBasis: '29%' },
  wide: { flexBasis: '100%', flexDirection: 'row' },
  footer: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 640,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  panel: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  selection: { paddingHorizontal: theme.spacing.sm, paddingTop: theme.spacing.sm },
  glass: { overflow: 'hidden', borderRadius: theme.radius.xl, padding: theme.spacing.sm },
}));

interface Props {
  original: Visit;
  center: Center;
  onClose: () => void;
}

export function RescheduleScreen({ original, center, onClose }: Props) {
  const { t, pick } = useLocale();
  const styles = useStyles();
  const shared = useVisitStyles();
  const { width, height, fontScale } = useWindowDimensions();
  const readable = width / Math.max(1, fontScale);
  const sticky = height >= 600 && fontScale <= 1.4 && readable >= 340;
  const online = useIsOnline();
  const [mode, setMode] = useState<Mode>(original.consultationMode);
  const [date, setDate] = useState(() =>
    original.appointmentDate < today() ? today() : original.appointmentDate,
  );
  const [time, setTime] = useState('');
  const [review, setReview] = useState(false);
  const site = original.siteId ?? undefined;
  const catalog = useServices(center.centerId, site);
  const slots = useSlots(center.centerId, date, original.serviceId ?? '', site);
  const save = useSaveVisit(center.centerId, original);
  const service = catalog.data?.services.find(item => item.id === original.serviceId);
  const available = (slots.data ?? []).filter(slot => !slot.extra);
  const hasTime = available.some(slot => slot.time === time);
  const valid =
    service &&
    catalog.data?.modes.includes(mode) &&
    !catalog.isError &&
    date >= today() &&
    hasTime &&
    !slots.isError;
  const disabled = !online || !valid || slots.isFetching || save.isPending;
  const name =
    original.familyMemberName ??
    (original.familyMemberId ? pick(['Membre de la famille', 'Family member']) : original.patientName);
  const title = pick(['Reprogrammer le rendez-vous', 'Reschedule appointment']);
  const back = () => {
    if (save.isPending) return;
    if (review) setReview(false);
    else onClose();
  };
  const submit = () => {
    if (disabled) return;
    if (!review) {
      setReview(true);
      return;
    }
    save.mutate(
      {
        kind: 'move',
        id: original.id,
        timing: {
          appointmentDate: date,
          startTime: time,
          durationMinutes: original.durationMinutes,
          consultationMode: mode,
        },
      },
      {
        onSuccess: () => { void hapticSuccess(); },
        onError: () => {
          void hapticError();
          setTime('');
          setReview(false);
        },
      },
    );
  };
  if (save.data)
    return (
      <AppShellScreen title={title} onBack={onClose}>
        <Banner tone="success" message={pick(['Rendez-vous reprogrammé', 'Appointment rescheduled'])} />
        <VisitFacts visit={save.data} centerName={center.centerName} />
        <Button title={t('mobile.titleApptDetail')} onPress={onClose} />
      </AppShellScreen>
    );

  const buttons = (
    <View style={readable < 320 ? shared.compact : shared.filterRow}>
      <Button
        variant="ghost"
        size="compact"
        fullWidth={false}
        disabled={save.isPending}
        title={review ? t('common.back') : t('common.cancel')}
        onPress={back}
      />
      <View style={readable >= 320 && shared.flex}>
        <Button
          title={
            review
              ? pick(['Confirmer le changement', 'Confirm reschedule'])
              : pick(['Vérifier', 'Review appointment'])
          }
          disabled={disabled}
          loading={save.isPending}
          iconRight={review ? 'checkCircle' : 'arrowRight'}
          onPress={submit}
        />
      </View>
    </View>
  );
  const actions = sticky ? <GlassSurface style={styles.glass}>{buttons}</GlassSurface> : buttons;
  const footer =
    hasTime && !review ? (
      <View style={styles.panel}>
        <View style={styles.selection}>
          <SelectedTime date={date} time={time} />
        </View>
        {actions}
      </View>
    ) : (
      actions
    );
  const status = statuses[original.status];
  return (
    <AppShellScreen
      key={review ? 'review' : 'choose'}
      title={title}
      onBack={back}
      contentStyle={styles.body}
      footer={sticky ? <View style={styles.footer}>{footer}</View> : null}
    >
      <View style={shared.head}>
        <ThemedText variant="title" accessibilityRole="header">
          {review
            ? pick(['Vérifier les changements', 'Review changes'])
            : pick(['Date et heure', 'Date and time'])}
        </ThemedText>
        <ThemedText variant="label" color="textMuted">
          {pick(['Étape', 'Step']) + ' ' + (review ? 2 : 1) + ' / 2'}
        </ThemedText>
      </View>
      <Card style={styles.hero}>
        <View style={shared.filterRow}>
          <Avatar name={name} size={avatarSize.md} />
          <View style={styles.stack}>
            <ThemedText color="onBrand" variant="title">
              {name}
            </ThemedText>
            <ThemedText color="onBrandMuted" variant="label">
              {center.centerName}
            </ThemedText>
          </View>
        </View>
        <View style={styles.current}>
          <View style={shared.head}>
            <ThemedText color="onBrandMuted" variant="label">
              {pick(['Rendez-vous actuel', 'Current appointment'])}
            </ThemedText>
            <Badge label={pick(status.label)} icon={status.icon} tone={status.tone} />
          </View>
          <ThemedText color="onBrand" variant="bodyLg" weight="semibold">
            {birthDateLabel(original.appointmentDate) +
              ' · ' +
              slotLabel(original.startTime) +
              ' · ' +
              original.durationMinutes +
              ' min'}
          </ThemedText>
          <ThemedText variant="label" color="onBrandMuted">
            {[
              original.serviceName ?? service?.name,
              pick(modes[original.consultationMode]),
              original.reference,
            ]
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
        </View>
      </Card>
      <Banner
        message={
          !online ? t('errors.offlineBanner') : save.isError ? pick(bookingErrorLabel(save.error)) : null
        }
      />
      {review ? (
        <Card style={shared.controls}>
          <SectionHeader title={pick(['Nouveau rendez-vous', 'New appointment'])} />
          <MetaText icon="calendar" variant="body" color="primaryStrong">
            {birthDateLabel(date) + ' · ' + slotLabel(time) + ' · ' + original.durationMinutes + ' min'}
          </MetaText>
          <MetaText icon={icons[mode]} variant="body" color="textBody">
            {pick(modes[mode])}
          </MetaText>
          {!valid ? (
            <Banner message={pick(['Choisissez un autre créneau.', 'Select another time.'])} />
          ) : null}
        </Card>
      ) : (
        <QueryState query={catalog} layout="choices">
          {data =>
            !service || !data.modes.length ? (
              <Banner
                tone="info"
                message={pick([
                  'Service indisponible dans ce centre.',
                  'This service is unavailable at this center.',
                ])}
              />
            ) : (
              <>
                <View style={shared.compact}>
                  <ThemedText variant="label" weight="semibold" color="textBody">
                    {t('mobile.apptFieldType')}
                  </ThemedText>
                  <View style={shared.wrap}>
                    {data.modes.map(item => (
                      <PressableScale
                        key={item}
                        accessibilityRole="button"
                        accessibilityLabel={pick(modes[item])}
                        accessibilityState={{ selected: item === mode }}
                        onPress={() => setMode(item)}
                        style={[
                          shared.option,
                          styles.mode,
                          readable < 340 && styles.wide,
                          item === mode && shared.selectedOption,
                        ]}
                      >
                        <Icon
                          name={icons[item]}
                          size={iconSize.md}
                          color={item === mode ? 'primaryText' : 'primaryStrong'}
                        />
                        <ThemedText
                          variant="label"
                          align="center"
                          weight="semibold"
                          color={item === mode ? 'primaryText' : 'textBody'}
                        >
                          {pick(modes[item])}
                        </ThemedText>
                      </PressableScale>
                    ))}
                  </View>
                </View>
                <View style={shared.compact}>
                  <ThemedText variant="label" weight="semibold" color="textBody">
                    {pick(['Nouvelle date', 'New date'])}
                  </ThemedText>
                  <AgendaDay
                    future
                    date={date}
                    onChange={next => {
                      if (next !== date) {
                        setDate(next);
                        setTime('');
                        save.reset();
                      }
                    }}
                  />
                </View>
                <AvailableTimes
                  query={slots}
                  date={date}
                  available={available}
                  selected={time}
                  onSelect={value => {
                    setTime(value);
                    save.reset();
                  }}
                />
              </>
            )
          }
        </QueryState>
      )}
      {!sticky ? footer : null}
    </AppShellScreen>
  );
}

import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { SlotSkeleton } from '@/components/Skeleton';
import { Banner } from '@/components/Banner';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import type { useSlots } from '../providerHooks';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { slotLabel, useVisitStyles } from './VisitFacts';
import { calendarParts } from '@/utils/dateTime';
import { hapticSelection } from '@/utils/haptics';
import type { Slot } from '../api/providerService';

const periods = [
  { label: ['Matin', 'Morning'], icon: 'sunrise', start: '00:00', end: '12:00' },
  { label: ['Après-midi', 'Afternoon'], icon: 'sun', start: '12:00', end: '17:00' },
  { label: ['Soir', 'Evening'], icon: 'moon', start: '17:00', end: '24:00' },
] as const;

export function SelectedTime({ date, time }: { date: string; time: string }) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  const { year, month, day } = calendarParts(date);
  const label = new Date(year, month - 1, day).toLocaleDateString(pick(['fr-FR', 'en-GB']), {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  return (
    <View style={styles.identity}>
      <IconTile icon="calendarCheck" tone="info" />
      <View style={styles.flex} accessible accessibilityLiveRegion="polite">
        <ThemedText variant="label" color="textMuted">
          {pick(['Date et heure choisies', 'Selected date and time'])}
        </ThemedText>
        <ThemedText weight="bold">
          {label + ' · '}
          <ThemedText weight="bold" color="primaryStrong">
            {slotLabel(time)}
          </ThemedText>
        </ThemedText>
      </View>
    </View>
  );
}

interface Props {
  available: readonly Slot[];
  selected: string;
  onSelect: (time: string) => void;
  inset?: boolean;
  booking?: boolean;
}

export function AvailableTimes({
  query,
  date,
  ...props
}: Props & { query: ReturnType<typeof useSlots>; date: string }) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  const { width, fontScale } = useWindowDimensions();
  const narrow = (width - (props.inset ? 32 : 0)) / Math.max(1, fontScale) < 340;
  const columns = narrow ? 2 : props.booking ? 4 : 3;
  return (
    <View style={styles.controls}>
      <SectionHeader title={pick(['Créneaux disponibles', 'Available times'])} />
      <QueryState query={query} skeleton={<SlotSkeleton columns={columns} />}>
        {() =>
          props.available.length ? (
            <TimeGroups columns={columns} key={date} {...props} />
          ) : (
            <Banner
              tone="info"
              message={pick([
                'Aucun créneau libre. Essayez une autre date.',
                'No slots available. Try another date.',
              ])}
            />
          )
        }
      </QueryState>
    </View>
  );
}

function TimeGroups({ available, selected, onSelect, booking = false, columns }: Props & { columns: number }) {
  const { pick } = useLocale();
  const styles = useVisitStyles();
  const narrow = columns === 2;
  const limit = columns * 2;
  const groups = periods
    .map(({ start, end, label, icon }) => ({
      start,
      label,
      icon,
      slots: available
        .filter(slot => slot.time >= start && slot.time < end)
        .sort((a, b) => a.time.localeCompare(b.time)),
    }))
    .filter(group => group.slots.length);
  const chosen = groups.find(group => group.slots.some(slot => slot.time === selected));
  const [expanded, setExpanded] = useState<string | null>(() => chosen?.start ?? groups[0]?.start ?? null);
  const [more, setMore] = useState(false);
  const open =
    expanded === null ? null : groups.some(group => group.start === expanded) ? expanded : groups[0]?.start;
  const extra = pick(['Surréservation', 'Overbooking']);
  return (
    <View style={styles.controls}>
      {groups.map(({ start, label, icon, slots }) => {
        const title = pick(label);
        const active = open === start;
        const choice = slots.find(slot => slot.time === selected);
        const visible = more ? slots : slots.slice(0, limit);
        if (choice && !visible.includes(choice)) visible[limit - 1] = choice;
        const count =
          slots.length +
          ' ' +
          (slots.length === 1
            ? pick(['créneau disponible', 'slot available'])
            : pick(['créneaux disponibles', 'slots available']));
        const detail =
          choice && !active
            ? (booking ? selected : slotLabel(selected)) + (choice.extra ? ' · ' + extra : '')
            : count;
        return (
          <Card key={start} style={styles.timeCard} reveal={false}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={title}
              accessibilityState={{ expanded: active }}
              accessibilityValue={{ text: detail }}
              style={[styles.filterRow, styles.slot]}
              onPress={() => {
                setExpanded(active ? null : start);
                setMore(false);
              }}
            >
              <IconTile
                round
                icon={icon}
                tone={icon === 'moon' || (booking && icon === 'sunrise') ? 'info' : 'accent'}
              />
              <View style={[styles.head, styles.flex]}>
                <ThemedText variant={booking ? 'title' : 'body'} weight="bold">
                  {title}
                </ThemedText>
                <ThemedText
                  style={booking && styles.slotBadge}
                  variant="caption"
                  weight="semibold"
                  color="primaryStrong"
                >
                  {detail}
                </ThemedText>
              </View>
              <Icon name={active ? 'chevronUp' : 'chevronDown'} color="primaryStrong" />
            </PressableScale>
            {active ? (
              <View style={styles.timeBody}>
                <View style={styles.timeGrid}>
                  {visible.map(slot => {
                    const value = booking ? slot.time : slotLabel(slot.time);
                    const current = selected === slot.time;
                    return (
                      <PressableScale
                        key={slot.time}
                        accessibilityRole="button"
                        accessibilityLabel={slot.extra ? value + ' · ' + extra : value}
                        accessibilityState={{ selected: current }}
                        onPress={() => {
                          if (!current) void hapticSelection();
                          onSelect(slot.time);
                        }}
                        style={[
                          styles.option,
                          narrow ? styles.timeWide : booking ? styles.bookingSlot : styles.timeSlot,
                          booking && styles.bookingTime,
                          current && styles.selectedOption,
                        ]}
                      >
                        <ThemedText
                          align="center"
                          variant="label"
                          weight="bold"
                          color={current ? 'primaryText' : 'textBody'}
                        >
                          {value}
                        </ThemedText>
                        {slot.extra ? (
                          <ThemedText
                            align="center"
                            variant="caption"
                            color={current ? 'primaryText' : 'warning'}
                          >
                            {extra}
                          </ThemedText>
                        ) : null}
                      </PressableScale>
                    );
                  })}
                </View>
                {slots.length > limit ? (
                  <Button
                    style={booking && styles.moreTimes}
                    size="compact"
                    variant={booking ? 'secondary' : 'ghost'}
                    iconRight={more ? 'chevronUp' : 'chevronDown'}
                    title={
                      more
                        ? pick(['Voir moins', 'Show less'])
                        : pick(['Voir plus', 'Show more']) + ' (' + (slots.length - limit) + ')'
                    }
                    onPress={() => setMore(value => !value)}
                  />
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

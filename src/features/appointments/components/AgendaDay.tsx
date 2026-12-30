import { View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { iconSize, makeStyles } from '@/theme';
import { birthDateValue, FIRST_BIRTH_YEAR } from '@/utils/dateOfBirth';
import { calendarParts } from '@/utils/dateTime';

import { today } from './VisitFacts';

const useStyles = makeStyles(theme => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.brandDeep,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.xs,
  },
  embedded: { borderWidth: 0 },
  light: {
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xs,
  },
  date: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.control.iconButton,
    paddingVertical: theme.spacing.xs,
  },
  inlineDate: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    columnGap: theme.spacing.sm,
  },
  // Balance the Today shortcut on the right so the label stays midway between the arrows.
  withShortcut: { paddingLeft: theme.control.iconButton },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  text: { flexShrink: 1 },
}));

function localDay(value: string, offset = 0) {
  const { year, month, day } = calendarParts(value);
  return new Date(year, month - 1, day + offset);
}

export function adjacentDay(value: string, offset: -1 | 1) {
  const parts = calendarParts(localDay(value, offset));
  return parts.year < FIRST_BIRTH_YEAR || parts.year > 9999 ? value : birthDateValue(parts);
}

export function AgendaDay({
  date,
  onChange,
  future = false,
  embedded = false,
}: {
  future?: boolean;
  embedded?: boolean;
  date: string;
  onChange: (day: string) => void;
}) {
  const { pick } = useLocale();
  const styles = useStyles();
  const current = today();
  const showToday = !future && date !== current;
  const foreground = future ? 'primaryStrong' : 'onBrand';
  const previous = adjacentDay(date, -1);
  const next = adjacentDay(date, 1);
  const locale = pick(['fr-FR', 'en-GB']);
  const day = localDay(date);
  const title =
    date === current
      ? pick(['Aujourd’hui', 'Today'])
      : previous === current
        ? pick(['Demain', 'Tomorrow'])
        : next === current
          ? pick(['Hier', 'Yesterday'])
          : day.toLocaleDateString(locale, { weekday: 'long' });
  const display = day.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const label = pick(['Date du rendez-vous', 'Appointment date']);
  return (
    <View style={[styles.bar, future && styles.light, embedded && styles.embedded]}>
      <IconButton
        icon="chevronLeft"
        variant="plain"
        color={foreground}
        glyphSize={iconSize.lg}
        accessibilityLabel={pick(['Jour précédent', 'Previous day'])}
        disabled={previous === date || (future && previous < current)}
        onPress={() => onChange(previous)}
      />
      <DateField
        label={label}
        value={date}
        placeholder={label}
        minimumDate={future ? localDay(current) : undefined}
        maximumDate={new Date(9999, 11, 31)}
        onChange={onChange}
        renderTrigger={(open, expanded) => (
          <PressableScale
            style={[styles.date, !future && styles.inlineDate, showToday && styles.withShortcut]}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            accessibilityLabel={[label, title, display].join(', ')}
            onPress={open}
          >
            <View style={styles.row}>
              <Icon name="calendar" color={foreground} size={future ? iconSize.md : iconSize.sm} />
              <ThemedText variant={future ? 'title' : 'bodyMedium'} style={styles.text} color={foreground} align="center">
                {title}
              </ThemedText>
            </View>
            <ThemedText
              variant={future ? 'label' : 'caption'}
              color={future ? 'textBody' : 'onBrandMuted'}
              align="center"
              accessibilityLiveRegion="polite"
            >
              {display}
            </ThemedText>
          </PressableScale>
        )}
      />
      {showToday ? (
        <IconButton
          icon="calendarCheck"
          variant="plain"
          color={foreground}
          accessibilityLabel={pick(['Aujourd’hui', 'Today'])}
          onPress={() => onChange(current)}
        />
      ) : null}
      <IconButton
        icon="chevronRight"
        variant="plain"
        color={foreground}
        glyphSize={iconSize.lg}
        accessibilityLabel={pick(['Jour suivant', 'Next day'])}
        disabled={next === date}
        onPress={() => onChange(next)}
      />
    </View>
  );
}

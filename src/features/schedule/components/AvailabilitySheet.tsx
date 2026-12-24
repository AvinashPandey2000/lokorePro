import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { DateField } from '@/components/DateField';
import { PressableScale } from '@/components/PressableScale';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { TextLink } from '@/components/TextLink';
import { ThemedText } from '@/components/ThemedText';
import { TimeField } from '@/components/TimeField';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts, validTimeRange } from '@/utils/dateTime';
import { makeStyles } from '@/theme';

import { useAddAvailability, useScheduleSites } from '../hooks';
import { BLOCK_KINDS, DAYS_OF_WEEK, siteNameForKey, titleForKind } from '../model';
import type { BlockKind } from '../model';

export interface AvailabilitySheetProps {
  visible: boolean;
  onClose: () => void;
  /** Which kind the sheet opens on ("Block a slot" opens on blocked time). */
  initialKind?: BlockKind;
  /** Pre-selects the site being viewed on the Schedule tab. */
  initialSiteKey?: string;
}

const YEARS_AHEAD = 5;

const KIND_LABEL_KEY: Record<BlockKind, 'schedule.kindAvail' | 'schedule.kindBreak' | 'schedule.kindBlock'> = {
  avail: 'schedule.kindAvail',
  break: 'schedule.kindBreak',
  blocked: 'schedule.kindBlock',
};

const useStyles = makeStyles((theme) => ({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  days: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    minWidth: 0,
    height: 40,
    borderRadius: theme.radius.md,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayActive: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
  pressed: { opacity: theme.opacity.pressed },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
  time: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
}));

// The 40pt day cells reach a 44pt touch target with this slop.
const DAY_HIT_SLOP = { top: 2, bottom: 2 };

/** Kind, site, weekday (or a specific date), start and end — the web portal's "Add availability" modal. */
export function AvailabilitySheet({ visible, onClose, initialKind = 'avail', initialSiteKey }: AvailabilitySheetProps) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const sites = useScheduleSites().data ?? [];
  const addAvailability = useAddAvailability();
  const [kind, setKind] = useState<BlockKind>(initialKind);
  const [mode, setMode] = useState<'weekly' | 'date'>('weekly');
  const [date, setDate] = useState(() => birthDateValue(calendarParts(new Date())));
  const [siteKey, setSiteKey] = useState<string | undefined>(initialSiteKey);
  const [day, setDay] = useState(0);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('12:00');
  const [timeError, setTimeError] = useState(false);

  // Each opening starts on the kind and site the caller asked for
  // (adjusted during render, not in an effect, to avoid a second pass).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setKind(initialKind);
      if (initialSiteKey) setSiteKey(initialSiteKey);
    }
  }

  const site = sites.find((item) => item.key === siteKey) ?? sites[0];

  const save = () => {
    if (!validTimeRange(start, end)) {
      setTimeError(true);
      return;
    }
    if (!site) return;
    addAvailability.mutate(
      { siteKey: site.key, kind, when: mode === 'weekly' ? { kind: 'weekly', day } : { kind: 'date', date }, start, end },
      {
        onSuccess: () => {
          onClose();
          showToast({ tone: 'success', title: kind === 'blocked' ? t('mobile.slotBlocked') : t('mobile.availabilityAdded') });
        },
        onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
      },
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={pick(titleForKind(kind))} closeLabel={t('common.close')}>
      <Segmented
        size="sm"
        options={BLOCK_KINDS.map((key) => ({ key, label: t(KIND_LABEL_KEY[key]) }))}
        value={kind}
        onChange={setKind}
      />
      <ThemedText variant="label">{t('mobile.schedSite')}</ThemedText>
      <View style={styles.options}>
        {sites.map((item) => (
          <Chip key={item.key} label={siteNameForKey(item.key)} active={site?.key === item.key} onPress={() => setSiteKey(item.key)} />
        ))}
      </View>
      <View style={styles.dayHead}>
        <ThemedText variant="label">{mode === 'weekly' ? t('mobile.schedDay') : t('mobile.pickerDate')}</ThemedText>
        <TextLink
          label={mode === 'weekly' ? t('mobile.pickerSpecificDate') : t('mobile.pickerWeekly')}
          onPress={() => setMode(mode === 'weekly' ? 'date' : 'weekly')}
        />
      </View>
      {mode === 'date' ? (
        <DateField
          label={t('mobile.pickerDate')}
          placeholder={t('mobile.pickerDate')}
          value={date}
          onChange={setDate}
          minimumDate={new Date()}
          maximumDate={new Date(new Date().getFullYear() + YEARS_AHEAD, 11, 31)}
          initialDate={new Date()}
        />
      ) : (
        <View style={styles.days} accessibilityRole="radiogroup" accessibilityLabel={t('mobile.schedDay')}>
          {DAYS_OF_WEEK.map((weekday, index) => {
            const active = day === index;
            return (
              <PressableScale
                key={weekday.key}
                onPress={() => setDay(index)}
                hitSlop={DAY_HIT_SLOP}
                accessibilityRole="radio"
                accessibilityLabel={pick(weekday.label)}
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [styles.day, active && styles.dayActive, pressed && styles.pressed]}
              >
                <ThemedText variant="caption" weight="bold" color={active ? 'primaryStrong' : 'textBody'} maxFontSizeMultiplier={1.2}>
                  {pick(weekday.short).slice(0, 2).toUpperCase()}
                </ThemedText>
              </PressableScale>
            );
          })}
        </View>
      )}
      <View style={styles.times}>
        <View style={styles.time}>
          <TimeField
            label={t('mobile.schedStart')}
            value={start}
            onChange={(value) => {
              setStart(value);
              setTimeError(false);
            }}
          />
        </View>
        <View style={styles.time}>
          <TimeField
            label={t('mobile.schedEnd')}
            value={end}
            onChange={(value) => {
              setEnd(value);
              setTimeError(false);
            }}
            error={timeError ? t('mobile.pickerTimeError') : null}
          />
        </View>
      </View>
      <Button title={t('mobile.addSlot')} onPress={save} loading={addAvailability.isPending} />
    </Sheet>
  );
}

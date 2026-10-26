import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { DateField } from '@/components/DateField';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { ThemedText } from '@/components/ThemedText';
import { TimeField } from '@/components/TimeField';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { birthDateValue } from '@/utils/dateOfBirth';
import { calendarParts, validTimeRange } from '@/utils/dateTime';
import { makeStyles } from '@/theme';

import { useAddAvailability, useScheduleSites } from '../hooks';
import { DAYS_OF_WEEK } from '../model';

export interface AvailabilitySheetProps {
  visible: boolean;
  onClose: () => void;
  /** "Schedule a break" / "Block time off" reuse the same sheet. */
  title?: string;
}

const WORKDAYS = DAYS_OF_WEEK.slice(0, 5);
const YEARS_AHEAD = 5;

const useStyles = makeStyles((theme) => ({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
  time: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
}));

/** Site, weekday or date, start and end — the web portal's "Add availability" modal. */
export function AvailabilitySheet({ visible, onClose, title }: AvailabilitySheetProps) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const sites = useScheduleSites().data ?? [];
  const addAvailability = useAddAvailability();
  const [mode, setMode] = useState<'weekly' | 'date'>('weekly');
  const [date, setDate] = useState(() => birthDateValue(calendarParts(new Date())));
  const [siteIndex, setSiteIndex] = useState(0);
  const [day, setDay] = useState(0);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('13:00');
  const [timeError, setTimeError] = useState(false);

  const save = () => {
    if (!validTimeRange(start, end)) {
      setTimeError(true);
      return;
    }
    const site = sites[siteIndex];
    if (!site) return;
    addAvailability.mutate(
      { siteKey: site.key, when: mode === 'weekly' ? { kind: 'weekly', day } : { kind: 'date', date }, start, end },
      {
        onSuccess: () => {
          onClose();
          showToast({ tone: 'success', title: t('mobile.availabilityAdded') });
        },
        onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
      },
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title ?? t('mobile.addAvailability')} closeLabel={t('common.close')}>
      <ThemedText variant="label" color="textBody">
        {t('mobile.schedSite')}
      </ThemedText>
      <View style={styles.options}>
        {sites.map((site, index) => (
          <Chip key={site.key} label={site.label} active={siteIndex === index} onPress={() => setSiteIndex(index)} />
        ))}
      </View>
      <Segmented
        size="sm"
        options={[
          { key: 'weekly', label: t('mobile.pickerWeekly') },
          { key: 'date', label: t('mobile.pickerSpecificDate') },
        ]}
        value={mode}
        onChange={setMode}
      />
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
        <>
          <ThemedText variant="label" color="textBody">
            {t('mobile.schedDay')}
          </ThemedText>
          <View style={styles.options}>
            {WORKDAYS.map((weekday, index) => (
              <Chip key={weekday.key} label={pick(weekday.short)} active={day === index} onPress={() => setDay(index)} />
            ))}
          </View>
        </>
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

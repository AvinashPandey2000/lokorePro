import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';

import { Button } from './Button';
import { Sheet } from './Sheet';

// Platform-native date/time picking through @react-native-community/datetimepicker
// (Expo's recommended picker). Android shows the system dialog; iOS shows the
// native picker inside our Sheet with explicit Cancel / Done, so a value is only
// committed when the user confirms.

export type PickerMode = 'date' | 'time';

export interface OpenPickerOptions {
  mode: PickerMode;
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  onConfirm: (date: Date) => void;
}

/** Android: open the system dialog imperatively. */
export const openAndroidPicker = ({ mode, value, minimumDate, maximumDate, onConfirm }: OpenPickerOptions): void => {
  DateTimePickerAndroid.open({
    mode,
    value,
    minimumDate,
    maximumDate,
    is24Hour: false,
    onValueChange: (_event, date) => onConfirm(date),
  });
};

interface IosPickerSheetProps extends OpenPickerOptions {
  visible: boolean;
  title: string;
  onClose: () => void;
}

const useStyles = makeStyles((theme) => ({
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  action: { flex: 1 },
  picker: { alignSelf: 'stretch' },
}));

/** iOS: the native picker inside a sheet, committed on Done. */
export function IosPickerSheet({
  visible,
  title,
  mode,
  value,
  minimumDate,
  maximumDate,
  onConfirm,
  onClose,
}: IosPickerSheetProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { t, lang } = useLocale();
  const [draft, setDraft] = useState(value);

  return (
    <Sheet visible={visible} onClose={onClose} title={title} closeLabel={t('common.close')}>
      <DateTimePicker
        value={draft}
        mode={mode}
        display={mode === 'date' ? 'inline' : 'spinner'}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        locale={mode === 'time' ? 'en_US' : lang === 'fr' ? 'fr_FR' : 'en_GB'}
        themeVariant={theme.dark ? 'dark' : 'light'}
        accentColor={theme.colors.primary}
        textColor={theme.colors.text}
        onValueChange={(_event, date) => setDraft(date)}
        style={styles.picker}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title={t('common.cancel')} variant="secondary" onPress={onClose} />
        </View>
        <View style={styles.action}>
          <Button
            title={t('common.done')}
            onPress={() => {
              onConfirm(draft);
              onClose();
            }}
          />
        </View>
      </View>
    </Sheet>
  );
}

export const isAndroid = Platform.OS === 'android';

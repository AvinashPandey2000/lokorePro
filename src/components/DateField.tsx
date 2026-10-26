import { useState } from 'react';

import { birthDateLabel, birthDateValue, FIRST_BIRTH_YEAR, initialBirthDate } from '@/utils/dateOfBirth';
import { calendarParts, clampCalendarDate } from '@/utils/dateTime';

import { IosPickerSheet, isAndroid, openAndroidPicker } from './DateTimeSheet';
import { PickerField } from './PickerField';

export interface DateFieldProps {
  label: string;
  placeholder: string;
  /** Calendar date as `YYYY-MM-DD`; never round-tripped through UTC. */
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Where the picker opens when there is no value yet. */
  initialDate?: Date;
}

/** Stores `YYYY-MM-DD`, displays `DD/MM/YYYY` in both app locales. */
export function DateField({
  label,
  placeholder,
  value,
  onChange,
  error,
  minimumDate = new Date(FIRST_BIRTH_YEAR, 0, 1),
  maximumDate = new Date(),
  initialDate,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const parts = clampCalendarDate(
    value ? calendarParts(value) : initialDate ? calendarParts(initialDate) : initialBirthDate('', new Date()),
    minimumDate,
    maximumDate,
  );
  const selected = new Date(parts.year, parts.month - 1, parts.day);
  const commit = (date: Date) =>
    onChange(birthDateValue(clampCalendarDate(calendarParts(date), minimumDate, maximumDate)));

  const openPicker = () => {
    if (isAndroid) {
      openAndroidPicker({ mode: 'date', value: selected, minimumDate, maximumDate, onConfirm: commit });
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <PickerField
        label={label}
        display={birthDateLabel(value)}
        placeholder={placeholder}
        icon="calendar"
        onOpen={openPicker}
        error={error}
        expanded={open}
      />
      {open ? (
        <IosPickerSheet
          visible
          title={label}
          mode="date"
          value={selected}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onConfirm={commit}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

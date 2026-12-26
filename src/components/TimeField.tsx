import { useState } from 'react';

import { slotLabel } from '@/utils/dateTime';
import { IosPickerSheet, isAndroid, openAndroidPicker } from './DateTimeSheet';
import { PickerField } from './PickerField';

export interface TimeFieldProps {
  label: string;
  /** 24-hour `HH:MM`. */
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
}

const pad = (value: number): string => String(value).padStart(2, '0');

export const toTimeValue = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const fromTimeValue = (value: string): Date => {
  const [hours = 0, minutes = 0] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};

export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const commit = (date: Date) => onChange(toTimeValue(date));

  const openPicker = () => {
    if (isAndroid) {
      openAndroidPicker({ mode: 'time', value: fromTimeValue(value), onConfirm: commit });
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <PickerField label={label} display={value ? slotLabel(value) : ''} placeholder="--:--" icon="clock" onOpen={openPicker} error={error} expanded={open} />
      {open ? (
        <IosPickerSheet
          visible
          title={label}
          mode="time"
          value={fromTimeValue(value)}
          onConfirm={commit}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

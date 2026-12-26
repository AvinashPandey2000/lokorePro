import { DialPicker } from '@/components/DialPicker';
import { TextField } from '@/components/TextField';
import { useLocale } from '@/core/i18n/useLocale';
import { formatPhoneInput, phonePlaceholder } from '@/utils/phone';

export interface PhoneFieldProps {
  variant?: 'default' | 'prominent';
  dial: string;
  onDialChange: (code: string) => void;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  onSubmitEditing?: () => void;
}

/** Dial-code picker + national number, formatted per country as the user types. */
export function PhoneField({ variant, dial, onDialChange, value, onChangeText, error, onSubmitEditing }: PhoneFieldProps) {
  const { t } = useLocale();
  return (
    <TextField
      variant={variant}
      label={t('auth.phoneLabel')}
      leftSlot={<DialPicker value={dial} onChange={onDialChange} />}
      placeholder={phonePlaceholder(dial) ?? t('auth.phoneLabel')}
      value={value}
      onChangeText={(next) => onChangeText(formatPhoneInput(next, dial))}
      error={error}
      leftIcon="phone"
      keyboardType="phone-pad"
      autoComplete="tel"
      textContentType="telephoneNumber"
      returnKeyType="next"
      onSubmitEditing={onSubmitEditing}
    />
  );
}

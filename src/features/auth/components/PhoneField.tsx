import { View } from 'react-native';

import { DialPicker } from '@/components/DialPicker';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { formatPhoneInput, phonePlaceholder } from '@/utils/phone';
import { makeStyles } from '@/theme';

export interface PhoneFieldProps {
  dial: string;
  onDialChange: (code: string) => void;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  onSubmitEditing?: () => void;
}

const useStyles = makeStyles((theme) => ({
  container: { gap: theme.spacing.sm },
}));

/** Dial-code picker + national number, formatted per country as the user types. */
export function PhoneField({ dial, onDialChange, value, onChangeText, error, onSubmitEditing }: PhoneFieldProps) {
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <View style={styles.container}>
      <ThemedText variant="label">{t('auth.phoneLabel')}</ThemedText>
      <TextField
        accessibilityLabel={t('auth.phoneLabel')}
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
    </View>
  );
}

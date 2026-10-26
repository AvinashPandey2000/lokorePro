import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { errorMessage } from '@/core/api/errorMessage';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { useRegisterProvider } from '@/features/auth/hooks';
import { validateBirthDate, validateName } from '@/utils/validators';
import type { ValidationError } from '@/utils/validators';
import { makeStyles } from '@/theme';

type Gender = 'male' | 'female';

type ProfileErrors = Partial<Record<'firstName' | 'lastName' | 'dob', ValidationError | null>>;

const useStyles = makeStyles((theme) => ({
  form: { gap: theme.spacing.lg },
  field: { gap: theme.spacing.sm },
}));

/** Sign-up step 3 — identity. Submits the registration, then verifies by OTP. */
export default function SignUpCompleteProfileScreen() {
  const styles = useStyles();
  const { t } = useLocale();
  const { draft, updateDraft } = useAuthFlow();
  const register = useRegisterProvider();
  const [firstName, setFirstName] = useState(draft.firstName ?? '');
  const [middleName, setMiddleName] = useState(draft.middleName ?? '');
  const [lastName, setLastName] = useState(draft.lastName ?? '');
  const [gender, setGender] = useState<Gender>(draft.gender ?? 'male');
  const [dob, setDob] = useState(draft.dateOfBirth ?? '');
  const [errors, setErrors] = useState<ProfileErrors>({});

  const message = (error: ValidationError | null | undefined) => (error ? t(error.key, error.params) : null);

  const submit = () => {
    if (register.isPending) return;
    const next: ProfileErrors = {
      firstName: validateName(firstName),
      lastName: validateName(lastName),
      dob: validateBirthDate(dob, new Date()),
    };
    setErrors(next);
    if (next.firstName || next.lastName || next.dob) return;
    const profile = {
      firstName: firstName.trim(),
      middleName: middleName.trim() || undefined,
      lastName: lastName.trim(),
      gender,
      dateOfBirth: dob,
    };
    updateDraft(profile);
    register.mutate(
      {
        email: draft.email ?? '',
        phone: draft.phone ?? '',
        password: draft.password ?? '',
        ...profile,
      },
      { onSuccess: () => router.push({ pathname: '/otp-verification', params: { intent: 'signup' } }) },
    );
  };

  return (
    <AuthScreen title={t('auth.profileHeading')} onBack={() => router.back()} step={t('auth.step3of3')}>
      <View style={styles.form}>
        <TextField
          label={t('auth.firstName')}
          value={firstName}
          onChangeText={(value) => {
            setFirstName(value);
            setErrors((current) => ({ ...current, firstName: null }));
          }}
          error={message(errors.firstName)}
          autoComplete="given-name"
          textContentType="givenName"
          autoCapitalize="words"
        />
        <TextField label={t('auth.middleName')} value={middleName} onChangeText={setMiddleName} autoComplete="additional-name" textContentType="middleName" autoCapitalize="words" />
        <TextField
          label={t('auth.lastName')}
          value={lastName}
          onChangeText={(value) => {
            setLastName(value);
            setErrors((current) => ({ ...current, lastName: null }));
          }}
          error={message(errors.lastName)}
          autoComplete="family-name"
          textContentType="familyName"
          autoCapitalize="words"
        />
        <View style={styles.field}>
          <ThemedText variant="label">{t('auth.gender')}</ThemedText>
          <Segmented
            size="sm"
            accessibilityLabel={t('auth.gender')}
            options={[
              { key: 'male', label: t('auth.genderMale') },
              { key: 'female', label: t('auth.genderFemale') },
            ]}
            value={gender}
            onChange={setGender}
          />
        </View>
        <DateField
          label={t('auth.dob')}
          placeholder={t('auth.dobPlaceholder')}
          value={dob}
          onChange={(value) => {
            setDob(value);
            setErrors((current) => ({ ...current, dob: null }));
          }}
          error={message(errors.dob)}
        />
        <Banner message={register.isError ? errorMessage(register.error, t) : null} />
        <Button title={t('auth.completeSignup')} onPress={submit} loading={register.isPending} />
        <Button title={t('auth.signInLink')} variant="ghost" onPress={() => router.dismissTo('/login')} />
      </View>
    </AuthScreen>
  );
}

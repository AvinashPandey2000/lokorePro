import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { RegistrationScreen } from '@/features/auth/components/RegistrationScreen';
import { Banner } from '@/components/Banner';
import { useAuthStyles } from '@/features/auth/useAuthStyles';
import { Button } from '@/components/Button';
import { QueryState } from '@/components/QueryState';
import { Flag } from '@/components/Flag';
import { Icon } from '@/components/Icon';
import { flagForRegion } from '@/core/i18n/languages';
import { Select } from '@/components/Select';
import { TextField } from '@/components/TextField';
import { useLocale } from '@/core/i18n/useLocale';
import { iconSize, makeStyles } from '@/theme';

import { useAuthFlow } from '../authFlow';
import { useRegistrationOptions } from '../hooks';

const useStyles = makeStyles(theme => ({ form: { gap: theme.spacing.lg } }));
export function ProviderRegistration() {
  const { t, pick, lang } = useLocale();
  const styles = useStyles();
  const auth = useAuthStyles();
  const { draft, updateDraft } = useAuthFlow();
  const [country, setCountry] = useState(draft.countryId ?? '');
  const [type, setType] = useState(draft.providerTypeId ?? '');
  const [first, setFirst] = useState(draft.firstName ?? '');
  const [last, setLast] = useState(draft.lastName ?? '');
  const countries = useRegistrationOptions();
  const types = useRegistrationOptions(country);
  const option = (row: NonNullable<typeof countries.data>[number]) => ({
    value: row.id,
    label: lang === 'en' && row.nameEn ? row.nameEn : row.nameFr,
  });
  const countryOption = (row: NonNullable<typeof countries.data>[number]) => {
    const flag = typeof row.flag === 'string' && /^\p{Regional_Indicator}{2}$/u.test(row.flag)
      ? row.flag
      : flagForRegion(typeof row.isoCode2 === 'string' ? row.isoCode2 : '');
    return { ...option(row), leading: flag ? <Flag emoji={flag} size={iconSize.md} /> : <Icon name="globe" /> };
  };
  const valid =
    first.trim() &&
    last.trim() &&
    countries.data?.some(row => row.id === country) &&
    types.data?.some(row => row.id === type);
  const choose = pick(['Sélectionner', 'Select']);
  const next = () => {
    if (!valid) return;
    updateDraft({ firstName: first.trim(), lastName: last.trim(), countryId: country, providerTypeId: type });
    router.push('/sign-up-account');
  };
  return (
    <RegistrationScreen step={2} title={t('auth.profileHeading')}>
      <View style={styles.form}>
        <QueryState query={countries} layout="field">
          {rows =>
            rows.length ? (
              <Select
                label={pick(['Pays d’exercice', 'Country of practice'])}
                placeholder={choose}
                leading={<Icon name="globe" />}
                options={rows.map(countryOption)}
                value={country}
                onChange={id => {
                  setCountry(id);
                  setType('');
                }}
              />
            ) : (
              <Banner message={t('common.noResults')} />
            )
          }
        </QueryState>
        {country ? (
          <QueryState query={types} layout="field">
            {rows =>
              rows.length ? (
                <Select
                  label={pick(['Profession', 'Profession'])}
                  placeholder={choose}
                  leading={<Icon name="stethoscope" />}
                  options={rows.map(option)}
                  value={type}
                  onChange={setType}
                />
              ) : (
                <Banner
                  message={pick([
                    'Aucune profession disponible pour ce pays.',
                    'No professions available for this country.',
                  ])}
                />
              )
            }
          </QueryState>
        ) : null}
        <TextField
          variant="prominent"
          label={t('auth.firstName')}
          leftIcon="user"
          value={first}
          onChangeText={setFirst}
          maxLength={100}
          autoComplete="given-name"
          autoCapitalize="words"
          autoCorrect={false}
        />
        <TextField
          variant="prominent"
          leftIcon="userDetails"
          label={t('auth.lastName')}
          value={last}
          onChangeText={setLast}
          maxLength={100}
          autoComplete="family-name"
          autoCapitalize="words"
          autoCorrect={false}
        />
        <Button
          title={t('auth.continueCta')}
          style={auth.submit}
          iconRight="arrowRight"
          onPress={next}
          disabled={!valid}
        />
      </View>
    </RegistrationScreen>
  );
}

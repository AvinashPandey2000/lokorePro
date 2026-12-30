import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { PressableScale } from '@/components/PressableScale';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import type { Appointment } from '@/features/appointments/model';
import type { Patient } from '@/features/patients/model';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useProviderIdentity } from '@/features/provider/hooks';
import { avatarSize, iconSize, makeStyles } from '@/theme';
import { hapticLight } from '@/utils/haptics';

import { normalizeSearch, directoryTerm } from '../clinicalSearch';
import { ClinicalResults } from './ClinicalResults';

const useStyles = makeStyles(theme => ({
  panel: {
    backgroundColor: theme.colors.brandDeep,
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.control.iconButton,
  },
  identity: { flex: 1, minWidth: 0 },
  results: { gap: theme.spacing.sm, padding: theme.spacing.md },
}));

interface MockData {
  patients: readonly Patient[];
  appointments: readonly Appointment[];
}

type HomeSearchProps = { mock: MockData } | { center?: string; day: string; time: string };

export function HomeSearch(props: HomeSearchProps) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const identity = useProviderIdentity().data;
  const [query, setQuery] = useState('');
  const [suggest, setSuggest] = useState(false);
  const [upcoming, setUpcoming] = useState(false);
  const term = query.trim();
  const debounced = useDebouncedValue(term);
  const label = pick(['Rechercher un patient ou un rendez-vous', 'Search patients or appointments']);
  const close = () => {
    Keyboard.dismiss();
    setQuery('');
    setSuggest(false);
    setUpcoming(false);
  };
  return (
    <>
      <View style={styles.panel}>
        <PressableScale
          style={styles.row}
          accessibilityRole="button"
          accessibilityLabel={[pick(['Ouvrir mon profil', 'Open my profile']), identity?.userName]
            .filter(Boolean)
            .join(', ')}
          onPress={() => {
            void hapticLight();
            router.push('/profile');
          }}
        >
          {identity ? (
            <Avatar size={avatarSize.lg} name={identity.userName} />
          ) : (
            <IconTile icon="doctor" size={avatarSize.lg} round />
          )}
          <View style={styles.identity}>
            <ThemedText variant="title" color="onBrand">
              {identity ? pick(['Bonjour, ', 'Hello, ']) + identity.userName : 'Loktoré Pro'}
            </ThemedText>
            <ThemedText variant="label" color="onBrandMuted">
              {identity ? pick(identity.specialty) : t('mobile.titleProfile')}
            </ThemedText>
          </View>
          <Icon name="chevronRight" size={iconSize.lg} color="onBrand" />
        </PressableScale>
        {'mock' in props || props.center ? (
          <TextField
            leftIcon="search"
            placeholder={label}
            accessibilityLabel={label}
            value={query}
            maxLength={100}
            onFocus={() => setSuggest(true)}
            onChangeText={value => {
              setQuery(value);
              setUpcoming(false);
              setSuggest(false);
            }}
            autoComplete="off"
            autoCorrect={false}
            spellCheck={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
        ) : null}
      </View>
      {term || upcoming || (suggest && !('mock' in props)) ? (
        <Card style={styles.results}>
          {'mock' in props ? (
            <MockResults data={props.mock} term={term} close={close} />
          ) : props.center ? (
            <>
              {!term && !upcoming ? (
                <Button
                  iconLeft="calendar"
                  variant="secondary"
                  size="compact"
                  title={pick(['Rendez-vous à venir', 'Upcoming appointments'])}
                  onPress={() => {
                    Keyboard.dismiss();
                    setUpcoming(true);
                  }}
                />
              ) : !upcoming && term.length < 2 ? (
                <ThemedText color="textMuted">
                  {pick(['Saisissez au moins deux caractères.', 'Enter at least two characters.'])}
                </ThemedText>
              ) : !upcoming && term !== debounced ? (
                <SkeletonList layout="people" />
              ) : (
                <ClinicalResults
                  key={term}
                  center={props.center}
                  term={term}
                  upcoming={upcoming}
                  day={props.day}
                  time={props.time}
                  close={close}
                />
              )}
              {!term ? (
                <Button variant="ghost" size="compact" title={t('common.close')} onPress={close} />
              ) : null}
            </>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}

function MockResults({ data, term, close }: { data: MockData; term: string; close: () => void }) {
  const { t } = useLocale();
  const search = normalizeSearch(term);
  const patients = data.patients.filter(
    row =>
      normalizeSearch(row.name).includes(search) ||
      row.id === search ||
      (!!directoryTerm(search) && directoryTerm(row.phone).includes(directoryTerm(search))),
  );
  const visits = data.appointments.filter(
    row => normalizeSearch(row.name).includes(search) || row.id === search,
  );
  return (
    <>
      {!patients.length && !visits.length ? <ThemedText>{t('common.noResults')}</ThemedText> : null}
      {patients.map(row => (
        <ListRow
          key={row.id}
          title={row.name}
          subtitle={t('mobile.tabPatients')}
          showChevron
          onPress={() => {
            close();
            router.push({ pathname: '/patient/[id]', params: { id: row.id } });
          }}
        />
      ))}
      {visits.map(row => (
        <ListRow
          key={row.id}
          title={row.name}
          subtitle={row.time + ' · ' + row.site}
          showChevron
          onPress={() => {
            close();
            router.push({ pathname: '/appointment/[id]', params: { id: row.id } });
          }}
        />
      ))}
    </>
  );
}

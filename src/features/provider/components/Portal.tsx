import { router } from 'expo-router';
import { type SkeletonLayout } from '@/components/Skeleton';
import { ThemedText } from '@/components/ThemedText';
import { makeStyles } from '@/theme';
import { View, useWindowDimensions } from 'react-native';
import { CenterEmpty, CenterPage } from './CenterPage';
import { CenterStats, openAgenda } from './CenterStats';
import { Badge } from '@/components/Badge';
import { IconTile } from '@/components/IconTile';
import { LanguageToggle } from './LanguageToggle';
import { useRegistrationOptions } from '@/features/auth/hooks';
import type { ReactNode } from 'react';

import { ProfileSummary } from './ProfileSummary';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { InfoRow } from '@/components/InfoRow';
import { QueryState } from '@/components/QueryState';
import { CenterSwitcher } from './CenterSwitcher';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';

import { useActiveCenter, usePortalProfile } from '../portalHooks';

export function CenterScope({
  layout,
  children,
  compact,
  customPlacement = false,
}: {
  layout: SkeletonLayout;
  children: (
    center: Center,
    picker: ReactNode,
    rows: readonly Center[],
    select: (id: string) => void,
  ) => ReactNode;
  compact?: boolean;
  customPlacement?: boolean;
}) {
  const { centers, active, select } = useActiveCenter();
  const picker = active ? (
    <CenterSwitcher compact={compact} active={active} centers={centers.data ?? []} select={select} />
  ) : null;
  return (
    <QueryState query={centers} layout={layout}>
      {rows =>
        active ? (
          <>
            {customPlacement ? null : picker}
            {children(active, picker, rows, select)}
          </>
        ) : (
          <CenterEmpty centers={centers} />
        )
      }
    </QueryState>
  );
}

function CenterStatus({ icon, title, value }: { icon: 'eye' | 'users'; title: string; value?: boolean }) {
  const { pick } = useLocale();
  const { width, fontScale } = useWindowDimensions();
  const label =
    value === undefined
      ? pick(['Indisponible', 'Unavailable'])
      : value
        ? pick(['Activé', 'Enabled'])
        : pick(['Désactivé', 'Disabled']);
  if (width / Math.max(1, fontScale) < 340) return <InfoRow icon={icon} label={title} value={label} />;
  return (
    <ListRow
      leading={<IconTile icon={icon} />}
      title={title}
      trailing={<Badge tone={value ? 'success' : 'neutral'} label={label} />}
    />
  );
}

export function PortalCenters() {
  const { t, pick } = useLocale();
  const scope = useActiveCenter();
  const { active: center, select } = scope;
  const rows = scope.centers.data ?? [];
  const profile = usePortalProfile();
  return (
    <CenterPage scope={scope} title={t('mobile.titleCenters')}>
      {center ? (
        <>
          <SectionHeader title={t('mobile.dashTodaySchedule')} />
          <CenterStats center={center} select={select} />
          <Card>
            <SectionHeader title={pick(['Informations du centre', 'Center information'])} />
            <QueryState query={profile} layout="details">
              {data => {
                const association = data.associations.find(
                  row => row.id === center.associationId && row.centerId === center.centerId,
                );
                return (
                  <>
                    <CenterStatus
                      icon="eye"
                      title={pick(['Visibilité publique', 'Public visibility'])}
                      value={association?.visible}
                    />
                    <CenterStatus
                      icon="users"
                      title={pick(['Délégation à l’accueil', 'Front desk delegation'])}
                      value={association?.delegated}
                    />
                  </>
                );
              }}
            </QueryState>
            <ListRow
              leading={<IconTile icon="gear" />}
              title={pick(['Paramètres du centre', 'Center settings'])}
              showChevron
              last
              onPress={() => router.push('/settings')}
            />
            <Button
              title={pick(['Voir les rendez-vous', 'View appointments'])}
              iconRight="arrowRight"
              onPress={() => openAgenda(center.centerId, 'today', select)}
            />
          </Card>
          {rows.length > 1 ? (
            <Card>
              <SectionHeader
                title={pick(['Tous les centres', 'All centers'])}
                subtitle={
                  t('appointments.count', { count: rows.reduce((sum, row) => sum + row.totalToday, 0) }) +
                  ' · ' +
                  pick(['À approuver', 'Needs approval']) +
                  ' (' +
                  rows.reduce((sum, row) => sum + row.pendingApprovalToday, 0) +
                  ')'
                }
              />
              {rows.map((row, index) => (
                <ListRow
                  key={row.centerId}
                  title={row.centerName}
                  subtitle={
                    t('appointments.count', { count: row.totalToday }) +
                    ' · ' +
                    pick(['À approuver', 'Needs approval']) +
                    ' (' +
                    row.pendingApprovalToday +
                    ')'
                  }
                  last={index === rows.length - 1}
                  showChevron
                  onPress={() => openAgenda(row.centerId, 'today', select)}
                />
              ))}
            </Card>
          ) : null}
        </>
      ) : null}
    </CenterPage>
  );
}
export function usePracticeLabels(profile: ReturnType<typeof usePortalProfile>, includeCountry = true) {
  const { lang } = useLocale();
  const countryId = profile.data?.countryId;
  const countries = useRegistrationOptions(includeCountry && countryId ? undefined : '');
  const types = useRegistrationOptions(profile.data?.providerTypeId ? (countryId ?? '') : '');
  const label = (row?: { nameEn?: string; nameFr: string }) =>
    lang === 'en' && row?.nameEn ? row.nameEn : row?.nameFr;
  const country = label(countries.data?.find(row => row.id === countryId));
  const profession = label(types.data?.find(row => row.id === profile.data?.providerTypeId));
  return { country, profession };
}

const useStyles = makeStyles(theme => ({
  language: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.md,
  },
}));

export function PortalProfile() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const profile = usePortalProfile();
  const { active } = useActiveCenter();
  const { country, profession } = usePracticeLabels(profile);
  return (
    <AppShellScreen title={t('mobile.titleProfile')} onBack={() => router.back()}>
      <QueryState query={profile} layout="profile">
        {data => (
          <>
            <ProfileSummary
              name={data.name}
              active={data.active}
              subtitle={profession || pick(['Professionnel de santé', 'Healthcare professional'])}
            />
            <Card>
              <SectionHeader title={t('mobile.profileContact')} />
              <InfoRow icon="mail" label={t('auth.emailLabel')} value={data.email} last={!data.phone} />
              {data.phone ? (
                <InfoRow icon="phone" label={pick(['Téléphone', 'Phone'])} value={data.phone} last />
              ) : null}
            </Card>

            <Card>
              <SectionHeader title={pick(['Exercice professionnel', 'Practice'])} />
              {country ? (
                <InfoRow
                  icon="globe"
                  label={pick(['Pays d’exercice', 'Country of practice'])}
                  value={country}
                />
              ) : null}
              <ListRow
                leading={<IconTile icon="medicalHome" />}
                title={t('mobile.titleCenters')}
                subtitle={active?.centerName}
                showChevron
                onPress={() => router.push('/centers')}
              />
              <ListRow
                leading={<IconTile icon="gear" />}
                title={t('mobile.titleSettings')}
                showChevron
                onPress={() => router.push('/settings')}
              />
              <View style={styles.language}>
                <ThemedText weight="semibold">{t('mobile.language')}</ThemedText>
                <LanguageToggle />
              </View>
            </Card>
          </>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

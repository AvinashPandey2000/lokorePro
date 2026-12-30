import { router, useIsFocused } from 'expo-router';
import { useClock } from '@/hooks/useClock';
import { useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FluidGrid } from '@/components/FluidGrid';
import { IconButton } from '@/components/IconButton';
import { IconTile } from '@/components/IconTile';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { CenterStats } from '@/features/provider/components/CenterStats';
import { ThemedText } from '@/components/ThemedText';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';
import { today } from '@/features/appointments/components/VisitFacts';
import { CenterSwitcher } from '@/features/provider/components/CenterSwitcher';
import { useActiveCenter } from '@/features/provider/portalHooks';
import { makeStyles } from '@/theme';
import { hapticLight } from '@/utils/haptics';

import { HomeSearch } from './HomeSearch';
import { TodayPanel } from './TodayPanel';

const shortcuts = [
  { label: 'mobile.titlePatients', icon: 'patientGroup', href: '/patients' },
  { label: 'mobile.titleRx', icon: 'clipboard', href: '/prescriptions' },
  { label: 'mobile.titleCenters', icon: 'medicalHome', href: '/centers' },
  { label: 'mobile.titleInvitations', icon: 'mail', href: '/invitations' },
] as const;

const useStyles = makeStyles(theme => ({
  content: { paddingTop: theme.spacing.sm, gap: theme.spacing.md },
  counter: { paddingVertical: theme.spacing.sm, gap: theme.spacing.xs },
  refresh: { alignSelf: 'flex-start' },
  pinned: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  actions: { gap: theme.spacing.sm },
  shortcut: {
    flexGrow: 1, flexDirection: 'row', alignItems: 'center',
    gap: theme.spacing.sm, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
  },
}));

export function ProviderDashboard() {
  const { t, pick } = useLocale();
  const styles = useStyles();
  const { centers, select, active } = useActiveCenter();
  const { height, fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const pinned = height >= 640 && fontScale <= 1.3;
  const now = useClock();
  const dayLabel = now.toLocaleDateString(pick(['fr-FR', 'en-GB']), {
    weekday: 'long', day: 'numeric', month: 'short',
  });
  const centerBar = active ? (
    <View style={pinned && styles.pinned}>
      <CenterSwitcher
        active={active}
        centers={centers.data ?? []}
        select={select}
        pinned={pinned}
        trailing={
          <IconButton
            icon="refresh"
            style={styles.refresh}
            variant="plain"
            color="primaryStrong"
            accessibilityLabel={pick(['Actualiser', 'Refresh'])}
            disabled={centers.isFetching}
            onPress={() => void centers.refetch()}
          />
        }
      />
    </View>
  ) : null;
  return (
    <AppShellScreen contentStyle={styles.content} title={t('mobile.dashTodaySchedule')} subtitle={dayLabel} chrome={pinned ? centerBar : null}>
      {!pinned ? centerBar : null}
      <HomeSearch key={focused ? active?.centerId : 'inactive'} center={active?.centerId} day={today()} time={now.toTimeString().slice(0, 5)} />
      <QueryState query={centers} layout="today">
        {() => active ? (
          <>
            <CenterStats center={active} select={select} cardStyle={styles.counter} />
            <TodayPanel center={active} date={today()} time={now.toTimeString().slice(0, 5)} />
          </>
        ) : (
          <EmptyState
            icon="medicalHome"
            action={<Button title={t('common.retry')} loading={centers.isFetching} onPress={() => void centers.refetch()} />}
            title={pick(['Aucun centre actif', 'No active centers'])}
            message={pick(['Vérifiez votre rattachement au centre.', 'Check your center association.'])}
          />
        )}
      </QueryState>
      <View style={styles.actions}>
        <SectionHeader title={pick(['Accès rapide', 'Quick actions'])} />
        <FluidGrid>
          {shortcuts.map(item => (
            <Card key={item.href} style={styles.shortcut} accessibilityLabel={t(item.label)}
              onPress={() => {
                void hapticLight();
                router.navigate(item.href);
              }}>
              <IconTile icon={item.icon} tone="info" />
              <ThemedText style={styles.flex} variant="label" weight="semibold">{t(item.label)}</ThemedText>
            </Card>
          ))}
        </FluidGrid>
      </View>
    </AppShellScreen>
  );
}

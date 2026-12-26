import { router, useIsFocused } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';
import { useDayVisits } from '@/features/appointments/providerHooks';
import { useRights } from '@/features/provider/portalHooks';
import { iconSize, makeStyles } from '@/theme';

const useStyles = makeStyles(theme => ({
  block: { gap: theme.spacing.md },
  empty: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  info: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  time: {
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  action: { flexBasis: '44%', flexGrow: 1, minWidth: 0 },
}));

export function TodayPanel({ center, date, time }: { center: Center; date: string; time: string }) {
  const styles = useStyles();
  const { pick, t } = useLocale();
  const focused = useIsFocused();
  const visits = useDayVisits(center.centerId, date, focused);
  const rights = useRights(center.associationId);
  const next = visits.data?.find(visit => visit.startTime >= time);
  const name = next?.familyMemberName ??
    (next?.familyMemberId ? pick(['Membre de la famille', 'Family member']) : next?.patientName);
  const label = t('mobile.schedNextAppt');
  const openVisit = () => {
    if (next) router.push({ pathname: '/appointment/[id]', params: { id: next.id, centerId: center.centerId } });
  };
  return (
    <View style={styles.block}>
      {visits.isError ? (
        <Button variant="secondary" title={pick(['Recharger les rendez-vous', 'Retry appointments'])}
          loading={visits.isFetching} onPress={() => void visits.refetch()} />
      ) : next ? (
        <Card style={styles.row} onPress={openVisit}
          accessibilityLabel={[label, next.startTime, name, center.centerName].join(', ')}>
          <View style={styles.time}>
            <ThemedText variant="h2" color="primaryStrong">{next.startTime}</ThemedText>
            <ThemedText variant="caption" color="primaryStrong">{next.durationMinutes} min</ThemedText>
          </View>
          <View style={styles.info}>
            <ThemedText variant="label" weight="semibold" color="primaryStrong">{label}</ThemedText>
            <ThemedText variant="title">{name}</ThemedText>
            <ThemedText variant="label" color="textMuted">{center.centerName}</ThemedText>
          </View>
          <Icon name="chevronRight" size={iconSize.md} color="primary" />
        </Card>
      ) : (
        <View style={styles.empty}>
          <Icon name={visits.isPending ? 'clock' : 'calendarCheck'} size={iconSize.md} />
          <ThemedText style={styles.info} color="textMuted" variant="label">
            {visits.isPending ? t('common.loading') :
              pick(['Aucun rendez-vous à venir confirmé aujourd’hui', 'No upcoming confirmed visits today'])}
          </ThemedText>
        </View>
      )}
      <View style={styles.actions}>
        {rights.data?.canBookAppointments && !rights.isError ? (
          <View style={styles.action}>
            <Button iconLeft="plus" title={pick(['Réserver', 'Book visit'])}
              onPress={() => router.push({ pathname: '/book-visit', params: { centerId: center.centerId } })} />
          </View>
        ) : null}
        <View style={styles.action}>
          <Button variant="secondary" iconLeft="calendarWeek" title={pick(['Planning', 'Schedule'])}
            onPress={() => router.navigate('/schedule')} />
        </View>
      </View>
    </View>
  );
}

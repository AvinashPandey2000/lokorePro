import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, View } from 'react-native';

import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { IconTile } from '@/components/IconTile';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { Segmented } from '@/components/Segmented';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useMarkNotificationRead, useNotifications } from '@/features/notifications/hooks';
import { countUnread } from '@/features/notifications/api/notificationsService';
import { makeStyles } from '@/theme';

const icons = {
  calendar: 'calendar',
  shield: 'shieldAccount',
  wallet: 'wallet',
  activity: 'mail',
  check: 'checkCircle',
  bell: 'bell',
} as const;

const useStyles = makeStyles(theme => ({
  shell: { padding: 0, paddingBottom: 0 },
  list: { padding: theme.spacing.lg, gap: theme.spacing.sm, paddingBottom: theme.spacing.xxl },
  heading: { marginTop: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md, padding: theme.spacing.md },
  unread: { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.border },
  body: { flex: 1, gap: theme.spacing.xs },
  dot: {
    width: theme.spacing.sm,
    height: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
  },
}));

export default function NotificationsScreen() {
  const styles = useStyles();
  const { t, pick, lang } = useLocale();
  const query = useNotifications();
  const mark = useMarkNotificationRead();
  const unread = countUnread(query.data);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const midnight = new Date(now);
  const today = midnight.setHours(0, 0, 0, 0);
  const yesterday = midnight.setDate(midnight.getDate() - 1);
  const group = (at: number) =>
    at >= today
      ? pick(['Aujourd’hui', 'Today'])
      : at >= yesterday
        ? pick(['Hier', 'Yesterday'])
        : pick(['Plus tôt', 'Earlier']);
  const rows = query.data?.filter(row => filter === 'all' || !row.read) ?? [];
  const readAll = () =>
    mark.mutate(undefined, {
      onSuccess: () => showToast({ tone: 'success', title: t('mobile.allNotifsRead') }),
    });
  return (
    <AppShellScreen
      title={t('mobile.titleNotifs')}
      onBack={() => router.back()}
      hideBell
      scrollable={false}
      contentStyle={styles.shell}
    >
      <QueryState query={query} layout="list">
        {() => (
          <FlatList
            contentContainerStyle={styles.list}
            data={rows}
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            ListHeaderComponent={
              <Segmented<'all' | 'unread'>
                options={[
                  { key: 'all', label: pick(['Toutes', 'All']) },
                  { key: 'unread', label: t('mobile.subUnread') + ' (' + unread + ')' },
                ]}
                value={filter}
                onChange={setFilter}
              />
            }
            ListEmptyComponent={
              <Card>
                <EmptyState
                  icon="bell"
                  title={
                    filter === 'unread'
                      ? t('mobile.emptyNotifs')
                      : pick(['Aucune notification', 'No notifications yet'])
                  }
                  message={
                    filter === 'all'
                      ? pick([
                          'Les alertes reçues pendant cette session apparaîtront ici.',
                          'Alerts received during this session will appear here.',
                        ])
                      : undefined
                  }
                />
              </Card>
            }
            renderItem={({ item, index }) => {
              const title = pick(item.title);
              const desc = pick(item.desc);
              const min = Math.max(0, Math.floor((now - item.at) / 60000));
              const at =
                min < 60
                  ? min
                    ? pick(['Il y a ' + min + ' min', min + ' min ago'])
                    : pick(['À l’instant', 'Just now'])
                  : new Date(item.at).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      day: item.at < yesterday ? 'numeric' : undefined,
                      month: item.at < yesterday ? 'short' : undefined,
                    });
              const previous = rows[index - 1];
              return (
                <>
                  {!previous || group(previous.at) !== group(item.at) ? (
                    <SectionHeader
                      style={styles.heading}
                      title={group(item.at)}
                      actionLabel={!index && unread ? t('mobile.markAll') : undefined}
                      onActionPress={readAll}
                    />
                  ) : null}
                  <Card
                    padded={false}
                    reveal={false}
                    style={[styles.row, !item.read && styles.unread]}
                    accessibilityLabel={[!item.read && t('mobile.subUnread'), title, desc, at]
                      .filter(Boolean)
                      .join(', ')}
                    onPress={() => {
                      if (!item.read) mark.mutate(item.id);
                      const href = hrefForTarget(item.target);
                      if (href && href !== '/notifications') router.push(href);
                    }}
                  >
                    <IconTile
                      icon={icons[item.icon]}
                      tone={
                        item.icon === 'wallet'
                          ? 'accent'
                          : item.icon === 'activity'
                            ? 'info'
                            : item.read
                              ? 'muted'
                              : 'brand'
                      }
                    />
                    <View style={styles.body}>
                      <ThemedText weight={item.read ? 'medium' : 'bold'}>{title}</ThemedText>
                      <ThemedText variant="label" color="textBody">
                        {desc}
                      </ThemedText>
                      <ThemedText variant="caption" color="textMuted">
                        {at}
                      </ThemedText>
                    </View>
                    {!item.read ? <View style={styles.dot} /> : null}
                  </Card>
                </>
              );
            }}
          />
        )}
      </QueryState>
    </AppShellScreen>
  );
}

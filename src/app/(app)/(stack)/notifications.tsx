import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import type { IconName } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { SubTabs } from '@/components/SubTabs';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/features/notifications/hooks';
import { countUnread } from '@/features/notifications/api/notificationsService';
import { makeStyles } from '@/theme';

type SubKey = 'all' | 'unread';

const ICONS: Record<string, IconName> = {
  calendar: 'calendar',
  shield: 'shield',
  wallet: 'wallet',
  activity: 'mail',
  check: 'check',
};

const useStyles = makeStyles((theme) => ({
  chrome: { paddingHorizontal: theme.spacing.lg },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.primary },
}));

export default function NotificationsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const [tab, setTab] = useState<SubKey>('all');
  const unread = countUnread(notifications.data);

  return (
    <AppShellScreen
      title={t('mobile.titleNotifs')}
      subtitle={notifications.data ? t('notifications.unreadCount', { count: unread }) : undefined}
      onBack={() => router.back()}
      hideBell
      chrome={
        <View style={styles.chrome}>
          <SubTabs
            tabs={[
              { key: 'all', label: t('mobile.subAll') },
              { key: 'unread', label: t('mobile.subUnread'), count: unread },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
      }
    >
      <Button
        title={t('mobile.markAll')}
        variant="secondary"
        disabled={unread === 0}
        loading={markAll.isPending}
        onPress={() => markAll.mutate(undefined, { onSuccess: () => showToast({ tone: 'success', title: t('mobile.allNotifsRead') }) })}
      />
      <QueryState query={notifications}>
        {(data) => {
          const rows = tab === 'unread' ? data.filter((notif) => !notif.read) : data;
          return (
            <Card elevated>
              {rows.length === 0 ? (
                <EmptyState icon="bell" title={t('mobile.emptyNotifs')} />
              ) : (
                rows.map((notif, index) => (
                  <ListRow
                    key={notif.id}
                    title={pick(notif.title)}
                    subtitle={`${pick(notif.desc)} · ${notif.at}`}
                    last={index === rows.length - 1}
                    leading={<IconTile icon={ICONS[notif.icon] ?? 'bell'} />}
                    trailing={notif.read ? undefined : <View style={styles.dot} accessibilityLabel={t('mobile.subUnread')} />}
                    onPress={() => {
                      if (!notif.read) markRead.mutate(notif.id);
                      const href = hrefForTarget(notif.target);
                      if (href) router.push(href);
                    }}
                  />
                ))
              )}
            </Card>
          );
        }}
      </QueryState>
    </AppShellScreen>
  );
}

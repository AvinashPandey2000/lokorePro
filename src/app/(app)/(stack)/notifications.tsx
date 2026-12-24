import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import type { IconName } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/features/notifications/hooks';
import { countUnread } from '@/features/notifications/api/notificationsService';
import { avatarSize, makeStyles } from '@/theme';

/** Server icon keys → glyphs; unknown keys fall back to a bell. */
const ICONS: Record<string, IconName> = {
  calendar: 'calendar',
  shield: 'shieldAccount',
  wallet: 'wallet',
  activity: 'mail',
  check: 'checkCircle',
};

const DOT = 10;

const useStyles = makeStyles((theme) => ({
  markAll: { alignSelf: 'flex-end' },
  list: { paddingHorizontal: theme.spacing.lg },
  row: { flexDirection: 'row', gap: theme.spacing.md, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  pressed: { opacity: theme.opacity.pressed },
  body: { flex: 1, minWidth: 0, gap: 2 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, marginTop: 6, backgroundColor: theme.colors.primary },
}));

export default function NotificationsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const unread = countUnread(notifications.data);

  return (
    <AppShellScreen
      title={t('mobile.titleNotifs')}
      subtitle={notifications.data ? t('notifications.unreadCount', { count: unread }) : undefined}
      onBack={() => router.back()}
      hideBell
    >
      <Button
        title={t('mobile.markAll')}
        variant="secondary"
        size="compact"
        fullWidth={false}
        style={styles.markAll}
        disabled={unread === 0}
        loading={markAll.isPending}
        onPress={() => markAll.mutate(undefined, { onSuccess: () => showToast({ tone: 'success', title: t('mobile.allNotifsRead') }) })}
      />
      <QueryState query={notifications}>
        {(data) => (
          <Card padded={false} style={styles.list}>
            {data.length === 0 ? (
              <EmptyState icon="bell" title={t('mobile.emptyNotifs')} />
            ) : (
              data.map((notif, index) => {
                const title = pick(notif.title);
                const desc = pick(notif.desc);
                return (
                  <Pressable
                    key={notif.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${notif.read ? '' : `${t('mobile.subUnread')}, `}${title}, ${desc}, ${notif.at}`}
                    onPress={() => {
                      if (!notif.read) markRead.mutate(notif.id);
                      const href = hrefForTarget(notif.target);
                      if (href) router.push(href);
                    }}
                    style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.pressed]}
                  >
                    <IconTile icon={ICONS[notif.icon] ?? 'bell'} size={avatarSize.md} />
                    <View style={styles.body}>
                      <ThemedText weight={notif.read ? 'medium' : 'bold'}>{title}</ThemedText>
                      <ThemedText variant="label" weight="regular" color="textMuted">
                        {desc}
                      </ThemedText>
                      <ThemedText variant="caption" color="textSubtle">
                        {notif.at}
                      </ThemedText>
                    </View>
                    {notif.read ? null : <View style={styles.dot} />}
                  </Pressable>
                );
              })
            )}
          </Card>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

import { env } from '@/core/config/env';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { useUnreadCount } from '@/features/notifications/hooks';
import { usePortalProfile } from '@/features/provider/portalHooks';
import { usePracticeLabels } from '@/features/provider/components/Portal';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useInvitations } from '@/features/invitations/hooks';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { useProviderIdentity } from '@/features/provider/hooks';
import { LEGACY_ROWS, menuBadge, MORE_GROUPS } from '@/features/provider/menu';
import { useSession } from '@/features/session/useSession';
import { avatarSize, makeStyles } from '@/theme';
import { hapticLight } from '@/utils/haptics';

const LEGACY_HREFS: Record<string, Href> = {
  LegacyHome: '/legacy/home',
  LegacyFeed: '/legacy/feed',
  LegacyReels: '/legacy/reels',
  LegacyChat: '/legacy/chat',
  LegacyNotifications: '/legacy/notifications',
};

const useStyles = makeStyles(theme => ({
  hero: {
    backgroundColor: theme.colors.brandDeep,
    borderColor: theme.colors.brandDeep,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  profileText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  list: { paddingVertical: 0 },
  row: { paddingVertical: theme.spacing.sm },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
}));

export default function MoreScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { signOut } = useSession();
  const live = env.authMode === 'live';
  const { data: identity, isPending: loadingIdentity } = useProviderIdentity();
  const { profession } = usePracticeLabels(usePortalProfile(live), false);
  const incoming = useInvitations().data?.incoming;
  const counts = { Notifications: useUnreadCount(), Invitations: live ? 0 : incoming?.length };
  const [expanded, setExpanded] = useState(false);
  const profile = t('mobile.titleProfile');
  const name = identity?.userName || profile;

  const open = (target: string) => {
    const href = hrefForTarget(target) ?? LEGACY_HREFS[target];
    if (href) {
      void hapticLight();
      router.push(href);
    }
  };

  return (
    <AppShellScreen title={t('mobile.titleMore')} subtitle={identity?.orgLabel}>
      <Card
        elevated
        style={styles.hero}
        onPress={() => {
          void hapticLight();
          router.push('/profile');
        }}
        accessibilityLabel={identity ? profile + ', ' + name : profile}
      >
        <Avatar name={name} initials={identity?.initials} size={avatarSize.lg} />
        <View style={styles.profileText}>
          <ThemedText variant="title" color="onBrand">
            {name}
          </ThemedText>
          {loadingIdentity ? <SkeletonList layout="line" /> : identity ? (
            <ThemedText variant="label" color="onBrandMuted">
              {[profession || pick(identity.specialty), identity.councilId].filter(Boolean).join(' · ')}
            </ThemedText>
          ) : null}
          {!live ? <Badge label={t('mobile.mfaOn')} tone="success" icon="shield" /> : null}
        </View>
        <Icon name="chevronRight" color="onBrand" />
      </Card>
      {MORE_GROUPS.map((group, index) => (
        <Card key={index} elevated style={styles.list}>
          {group.map((row, i) => {
            const badge = menuBadge(row, counts);
            return (
              <ListRow
                key={row.target}
                style={styles.row}
                title={pick(row.label)}
                last={i === group.length - 1}
                showChevron
                leading={<IconTile icon={row.icon} size={avatarSize.sm} />}
                trailing={badge ? <Badge label={badge} tone="brand" /> : undefined}
                onPress={() => open(row.target)}
              />
            );
          })}
        </Card>
      ))}
      <View style={styles.actions}>
        <LanguageToggle outlined />
        <Button
          title={t('mobile.signout')}
          size="compact"
          fullWidth={false}
          variant="dangerSoft"
          iconLeft="logout"
          onPress={() => void signOut('user')}
        />
      </View>
      <Button
        title={t('legacy.sectionTitle')}
        size="compact"
        variant="ghost"
        iconRight={expanded ? 'chevronUp' : 'chevronDown'}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded ? (
        <Card style={styles.list}>
          {LEGACY_ROWS.map((row, index) => (
            <ListRow
              key={row.target}
              title={pick(row.label)}
              last={index === LEGACY_ROWS.length - 1}
              showChevron
              leading={<IconTile icon={row.icon} tone="muted" />}
              onPress={() => open(row.target)}
            />
          ))}
        </Card>
      ) : null}
    </AppShellScreen>
  );
}

import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useInvitations } from '@/features/invitations/hooks';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { useProviderIdentity } from '@/features/provider/hooks';
import { LEGACY_ROWS, menuBadge, MORE_ROWS } from '@/features/provider/menu';
import { useSession } from '@/features/session/useSession';
import { avatarSize, makeStyles } from '@/theme';

const LEGACY_HREFS: Record<string, Href> = {
  LegacyHome: '/legacy/home',
  LegacyFeed: '/legacy/feed',
  LegacyReels: '/legacy/reels',
  LegacyChat: '/legacy/chat',
  LegacyNotifications: '/legacy/notifications',
};

const useStyles = makeStyles((theme) => ({
  profile: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  profileText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  list: { paddingVertical: 0 },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  langText: { flex: 1, minWidth: 0 },
}));

export default function MoreScreen() {
  const styles = useStyles();
  const { t, pick, lang } = useLocale();
  const { signOut } = useSession();
  const identity = useProviderIdentity().data;
  const incoming = useInvitations().data?.incoming;
  const liveCounts = incoming ? { Invitations: incoming.length } : {};

  const open = (target: string) => {
    const href = hrefForTarget(target) ?? LEGACY_HREFS[target];
    if (href) router.push(href);
  };

  return (
    <AppShellScreen title={t('mobile.titleMore')} subtitle={identity?.orgLabel}>
      <Card
        elevated
        onPress={() => router.push('/profile')}
        accessibilityLabel={identity ? `${identity.userName}, ${pick(identity.specialty)} · ${identity.councilId}, ${t('mobile.mfaOn')}` : undefined}
      >
        <View style={styles.profile}>
          <Avatar name={identity?.userName} initials={identity?.initials} size={avatarSize.lg} />
          <View style={styles.profileText}>
            <ThemedText variant="title" numberOfLines={2}>
              {identity?.userName ?? ' '}
            </ThemedText>
            <ThemedText variant="caption" color="textMuted">
              {identity ? `${pick(identity.specialty)} · ${identity.councilId}` : ' '}
            </ThemedText>
            <Badge label={t('mobile.mfaOn')} tone="success" icon="shield" />
          </View>
          <Icon name="chevronRight" size={22} color="textSubtle" />
        </View>
      </Card>
      <Card elevated reveal={1} style={styles.list}>
        {MORE_ROWS.map((row, index) => {
          const badge = menuBadge(row, liveCounts);
          return (
            <ListRow
              key={row.target}
              title={pick(row.label)}
              subtitle={row.sub ? pick(row.sub) : undefined}
              last={index === MORE_ROWS.length - 1}
              showChevron
              leading={<IconTile icon={row.icon} size={40} />}
              trailing={badge ? <Badge label={badge} tone="brand" /> : undefined}
              onPress={() => open(row.target)}
            />
          );
        })}
      </Card>
      {/* Design: a soft danger-outlined pill; the shared Button has no such variant yet. */}
      <Button title={t('mobile.signout')} variant="dangerSoft" iconLeft="logout" onPress={() => void signOut('user')} />
      <Card elevated reveal={2}>
        <View style={styles.langRow}>
          <IconTile icon="translate" />
          <View style={styles.langText}>
            <ThemedText weight="semibold">{t('mobile.language')}</ThemedText>
            <ThemedText variant="caption" color="textMuted">
              {LANGUAGE_META[lang].nativeName}
            </ThemedText>
          </View>
          <LanguageToggle />
        </View>
      </Card>
      <Card elevated reveal={3}>
        <SectionHeader title={t('legacy.sectionTitle')} subtitle={t('legacy.sectionSubtitle')} />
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
    </AppShellScreen>
  );
}

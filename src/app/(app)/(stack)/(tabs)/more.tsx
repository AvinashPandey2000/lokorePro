import { router } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { LANGUAGE_META } from '@/core/i18n/languages';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { AvailabilityToggle } from '@/features/provider/components/AvailabilityToggle';
import { LanguageToggle } from '@/features/provider/components/LanguageToggle';
import { useProviderIdentity } from '@/features/provider/hooks';
import { LEGACY_ROWS, MORE_ROWS } from '@/features/provider/menu';
import { useSession } from '@/features/session/useSession';
import { avatarSize, makeStyles } from '@/theme';
import type { Href } from 'expo-router';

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
  langRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  langText: { flex: 1, minWidth: 0 },
}));

export default function MoreScreen() {
  const styles = useStyles();
  const { t, pick, lang } = useLocale();
  const { signOut } = useSession();
  const identity = useProviderIdentity().data;

  const open = (target: string) => {
    const href = hrefForTarget(target) ?? LEGACY_HREFS[target];
    if (href) router.push(href);
  };

  return (
    <AppShellScreen title={t('mobile.titleMore')} subtitle={identity?.orgLabel}>
      <Card elevated style={styles.profile}>
        <Avatar name={identity?.userName} initials={identity?.initials} size={avatarSize.xl} />
        <View style={styles.profileText}>
          <ThemedText variant="title">{identity?.userName ?? ' '}</ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {identity ? `${pick(identity.specialty)} · ${identity.orgLabel}` : ' '}
          </ThemedText>
          <Badge label={t('mobile.mfaOn')} tone="success" icon="shield" />
        </View>
      </Card>
      <Card elevated reveal={1}>
        <AvailabilityToggle />
      </Card>
      <Card elevated reveal={2}>
        {MORE_ROWS.map((row, index) => (
          <ListRow
            key={row.target}
            title={pick(row.label)}
            subtitle={row.sub ? pick(row.sub) : undefined}
            last={index === MORE_ROWS.length - 1}
            showChevron
            leading={<IconTile icon={row.icon} />}
            trailing={row.badge ? <Badge label={row.badge} tone="brand" /> : undefined}
            onPress={() => open(row.target)}
          />
        ))}
      </Card>
      <Card elevated reveal={3}>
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
      <Card elevated reveal={4}>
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
      <Button title={t('mobile.signout')} variant="destructive" iconLeft="logout" onPress={() => void signOut('user')} />
    </AppShellScreen>
  );
}

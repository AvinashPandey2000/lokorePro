import { router } from 'expo-router';
import { DrawerContentScrollView } from 'expo-router/drawer';
import type { DrawerContentComponentProps } from 'expo-router/drawer';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useSession } from '@/features/session/useSession';
import { makeStyles } from '@/theme';

import { useProviderIdentity } from '../hooks';
import { DRAWER_MENU } from '../menu';
import { AvailabilityToggle } from './AvailabilityToggle';
import { LanguageToggle } from './LanguageToggle';

const useStyles = makeStyles((theme) => ({
  content: { paddingBottom: theme.spacing.xl, backgroundColor: theme.colors.card, flexGrow: 1 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  identityText: { flex: 1, minWidth: 0 },
  avail: {
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
  },
  group: { paddingTop: theme.spacing.md },
  groupLabel: { letterSpacing: 1, paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xs },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.control.iconButton,
    paddingHorizontal: theme.spacing.lg,
  },
  itemLabel: { flex: 1 },
  pressed: { opacity: theme.opacity.pressed },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  signOut: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: theme.control.iconButton,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.dangerSurface,
  },
}));

export function DrawerContent(props: DrawerContentComponentProps) {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { signOut } = useSession();
  const identity = useProviderIdentity().data;

  const go = (target: string) => {
    props.navigation.closeDrawer();
    const href = hrefForTarget(target);
    if (href) router.navigate(href);
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.content}>
      <View style={styles.identity}>
        <Avatar name={identity?.userName} initials={identity?.initials} tone="brand" />
        <View style={styles.identityText}>
          <ThemedText weight="bold" numberOfLines={1}>
            {identity?.userName ?? ' '}
          </ThemedText>
          <ThemedText variant="caption" color="textMuted" numberOfLines={1}>
            {identity ? `${pick(identity.specialty)} · ${identity.orgLabel}` : ' '}
          </ThemedText>
        </View>
      </View>
      <View style={styles.avail}>
        <AvailabilityToggle />
      </View>
      {DRAWER_MENU.map((group) => (
        <View key={group.group[1]} style={styles.group}>
          <ThemedText variant="caption" weight="bold" color="textSubtle" style={styles.groupLabel}>
            {pick(group.group).toUpperCase()}
          </ThemedText>
          {group.items.map((item) => (
            <Pressable
              key={`${group.group[1]}-${item.target}`}
              onPress={() => go(item.target)}
              accessibilityRole="button"
              accessibilityLabel={item.badge ? `${pick(item.label)} (${item.badge})` : pick(item.label)}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <Icon name={item.icon} size={20} color="textBody" />
              <ThemedText weight="semibold" color="textBody" numberOfLines={1} style={styles.itemLabel}>
                {pick(item.label)}
              </ThemedText>
              {item.badge ? <Badge label={item.badge} tone="brand" /> : null}
            </Pressable>
          ))}
        </View>
      ))}
      <View style={styles.footer}>
        <LanguageToggle />
        <Pressable
          onPress={() => {
            props.navigation.closeDrawer();
            void signOut('user');
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Icon name="logout" size={18} color="danger" />
          <ThemedText variant="label" color="danger">
            {t('mobile.signout')}
          </ThemedText>
        </Pressable>
      </View>
    </DrawerContentScrollView>
  );
}

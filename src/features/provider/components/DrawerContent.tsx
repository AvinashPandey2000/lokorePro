import { router, usePathname } from 'expo-router';
import { DrawerContentScrollView } from 'expo-router/drawer';
import type { DrawerContentComponentProps } from 'expo-router/drawer';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useInvitations } from '@/features/invitations/hooks';
import { useSession } from '@/features/session/useSession';
import { avatarSize, iconSize, makeStyles, useTheme } from '@/theme';

import { useProviderIdentity } from '../hooks';
import { DRAWER_MENU, menuBadge } from '../menu';
import { AvailabilityToggle } from './AvailabilityToggle';
import { LanguageToggle } from './LanguageToggle';

/** Width of the brand bar that marks the current destination. */
const ACTIVE_BAR = 3;
/** Count bubble diameter (matches the design's 22pt badge). */
const COUNT_SIZE = 22;

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.card },
  content: { paddingBottom: theme.spacing.md, backgroundColor: theme.colors.card },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  identityText: { flex: 1, minWidth: 0, gap: 1 },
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
    // The bar is drawn inside the row (like an inset shadow), so it never shifts the content.
    paddingLeft: theme.spacing.lg - ACTIVE_BAR,
    paddingRight: theme.spacing.lg,
    borderLeftWidth: ACTIVE_BAR,
    borderLeftColor: 'transparent',
  },
  itemActive: { backgroundColor: theme.colors.primarySoft, borderLeftColor: theme.colors.primary },
  itemLabel: { flex: 1 },
  pressed: { backgroundColor: theme.colors.background },
  count: {
    minWidth: COUNT_SIZE,
    height: COUNT_SIZE,
    paddingHorizontal: 6,
    borderRadius: COUNT_SIZE / 2,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.card,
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
  signOutPressed: { opacity: theme.opacity.pressed },
}));

export function DrawerContent(props: DrawerContentComponentProps) {
  const styles = useStyles();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, pick } = useLocale();
  const { signOut } = useSession();
  const pathname = usePathname();
  const identity = useProviderIdentity().data;
  const invitations = useInvitations().data;
  const liveCounts: Partial<Record<string, number>> = invitations ? { Invitations: invitations.incoming.length } : {};

  const go = (target: string) => {
    props.navigation.closeDrawer();
    const href = hrefForTarget(target);
    if (href) router.navigate(href);
  };

  return (
    <View style={styles.root}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          <Avatar name={identity?.userName} initials={identity?.initials} size={avatarSize.md} tone="brand" />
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
            {group.items.map((item) => {
              const href = hrefForTarget(item.target);
              const active = typeof href === 'string' && href === pathname;
              const badge = menuBadge(item, liveCounts);
              const color = active ? 'primaryStrong' : 'textBody';
              return (
                <Pressable
                  key={`${group.group[1]}-${item.target}`}
                  onPress={() => go(item.target)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={badge ? `${pick(item.label)} (${badge})` : pick(item.label)}
                  style={({ pressed }) => [styles.item, active && styles.itemActive, pressed && !active && styles.pressed]}
                >
                  <Icon name={item.icon} size={iconSize.md} color={color} />
                  <ThemedText weight="semibold" color={color} numberOfLines={1} style={styles.itemLabel}>
                    {pick(item.label)}
                  </ThemedText>
                  {badge ? (
                    <View style={styles.count}>
                      <ThemedText variant="caption" weight="bold" color="primaryText">
                        {badge}
                      </ThemedText>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </DrawerContentScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + theme.spacing.md }]}>
        <LanguageToggle />
        <Pressable
          onPress={() => {
            props.navigation.closeDrawer();
            void signOut('user');
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.signOut, pressed && styles.signOutPressed]}
        >
          <Icon name="logout" size={18} color="danger" />
          <ThemedText variant="label" weight="semibold" color="danger">
            {t('mobile.signout')}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

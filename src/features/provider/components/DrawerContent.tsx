import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { getDrawerStatusFromState, type DrawerContentComponentProps } from 'expo-router/drawer';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SkeletonList } from '@/components/Skeleton';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { env } from '@/core/config/env';
import { useLocale } from '@/core/i18n/useLocale';
import { hrefForTarget } from '@/core/notifications/notificationTarget';
import { useInvitations } from '@/features/invitations/hooks';
import { useSession } from '@/features/session/useSession';
import { avatarSize, iconSize, makeStyles, useTheme } from '@/theme';
import { hapticLight } from '@/utils/haptics';

import { useProviderIdentity } from '../hooks';
import { DRAWER_MENU, menuBadge } from '../menu';
import { AvailabilityToggle } from './AvailabilityToggle';
import { DrawerCenter } from './CenterSwitcher';
import { LanguageToggle } from './LanguageToggle';

const LOGO = require('@assets/images/loctoreLogo2.png');

const useStyles = makeStyles(theme => ({
  root: { flex: 1, backgroundColor: theme.colors.card },
  top: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingLeft: theme.spacing.lg, paddingRight: theme.spacing.md, paddingVertical: theme.spacing.sm,
  },
  logo: { width: 100, height: 32 },
  close: { borderRadius: theme.radius.pill },
  scroll: { flex: 1, marginBottom: theme.spacing.sm },
  content: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  identity: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    padding: theme.spacing.md, borderRadius: theme.radius.lg, overflow: 'hidden',
  },
  center: { marginTop: theme.spacing.sm },
  identityText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  avail: {
    marginTop: theme.spacing.sm, padding: theme.spacing.md,
    borderRadius: theme.radius.md, backgroundColor: theme.colors.background,
  },
  heading: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    marginTop: theme.spacing.lg, marginBottom: theme.spacing.xs, paddingHorizontal: theme.spacing.sm,
  },
  groupLabel: { flexShrink: 1 },
  rule: { flex: 1, height: 1, backgroundColor: theme.colors.borderSubtle },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    minHeight: theme.control.inputHeight, borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
  },
  itemActive: { backgroundColor: theme.colors.primarySoft },
  itemLabel: { flex: 1, minWidth: 0 },
  pressed: { opacity: theme.opacity.pressed },
  count: {
    minWidth: theme.spacing.xl, minHeight: theme.spacing.xl,
    paddingHorizontal: theme.spacing.sm, borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primarySoft, alignItems: 'center', justifyContent: 'center',
  },
  countActive: { backgroundColor: theme.colors.primary },
  footer: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm,
    borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle,
  },
  signOut: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: theme.spacing.sm, minHeight: theme.control.iconButton, maxWidth: '100%',
    paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.dangerSurface,
  },
  signOutText: { flexShrink: 1 },
}));

export function DrawerContent({ navigation, state }: DrawerContentComponentProps) {
  const open = getDrawerStatusFromState(state) === 'open';
  const styles = useStyles();
  const theme = useTheme();
  const { t, pick } = useLocale();
  const { signOut } = useSession();
  const pathname = usePathname();
  const { data: identity, isPending: loadingIdentity } = useProviderIdentity();
  const invitations = useInvitations().data;
  const liveCounts: Partial<Record<string, number>> = invitations ? { Invitations: invitations.incoming.length } : {};
  const close = () => navigation.closeDrawer();
  const go = (target: string) => {
    close();
    const href = hrefForTarget(target);
    if (href) {
      if (href !== pathname) void hapticLight();
      router.navigate(href);
    }
  };
  const name = identity?.userName || t('mobile.titleProfile');
  const profileLabel = pick(['Voir le profil', 'View profile']);

  return (
    <SafeAreaView
      style={styles.root}
      edges={['top', 'left', 'bottom']}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      onAccessibilityEscape={close}
    >
      <View style={styles.top}>
        <Image source={LOGO} style={styles.logo} contentFit="contain" tintColor={theme.colors.primary} accessibilityLabel="Loktoré" />
        <IconButton icon="close" style={styles.close} accessibilityLabel={t('common.close')} onPress={close} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={profileLabel + ', ' + name}
          onPress={() => go('Profile')}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <LinearGradient
            colors={[theme.colors.brandDeep, theme.colors.brandGradient[1]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.identity}
          >
            {identity ? (
              <Avatar name={name} initials={identity.initials} size={avatarSize.md} />
            ) : <Icon name="doctor" size={iconSize.xl} color="onBrand" />}
            <View style={styles.identityText}>
              {loadingIdentity ? <SkeletonList layout="line" /> : (
                <ThemedText variant="title" color="onBrand">{name}</ThemedText>
              )}
              <ThemedText variant="label" color="onBrandMuted">
                {identity ? [pick(identity.specialty), identity.orgLabel].filter(Boolean).join(' · ') : profileLabel}
              </ThemedText>
            </View>
            <Icon name="chevronRight" size={iconSize.md} color="onBrand" />
          </LinearGradient>
        </PressableScale>
        {open && env.authMode === 'live' ? (
          <View style={styles.center}><DrawerCenter /></View>
        ) : null}
        {env.authMode === 'mock' ? (
          <View style={styles.avail}><AvailabilityToggle showHint={false} /></View>
        ) : null}
        {DRAWER_MENU.map(group => (
          <View key={group.group[1]}>
            <View style={styles.heading}>
              <ThemedText accessibilityRole="header" variant="caption" weight="bold" color="textMuted" style={styles.groupLabel}>
                {pick(group.group).toUpperCase()}
              </ThemedText>
              <View style={styles.rule} />
            </View>
            {group.items.map(item => {
              const href = hrefForTarget(item.target);
              const active = typeof href === 'string' && href === pathname;
              const badge = env.authMode === 'live' ? undefined : menuBadge(item, liveCounts);
              const label = pick(item.label);
              return (
                <PressableScale
                  key={item.target}
                  onPress={() => go(item.target)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={badge ? label + ' (' + badge + ')' : label}
                  style={({ pressed }) => [styles.item, active && styles.itemActive, pressed && styles.pressed]}
                >
                  <Icon name={item.icon} size={iconSize.lg} color={active ? 'primaryStrong' : 'textMuted'} />
                  <ThemedText weight={active ? 'bold' : 'medium'} color={active ? 'primaryStrong' : 'textBody'} style={styles.itemLabel}>
                    {label}
                  </ThemedText>
                  {badge ? (
                    <View style={[styles.count, active && styles.countActive]}>
                      <ThemedText variant="caption" weight="bold" color={active ? 'primaryText' : 'primaryStrong'}>
                        {badge}
                      </ThemedText>
                    </View>
                  ) : null}
                  {active ? <Icon name="check" size={iconSize.md} color="primaryStrong" /> : null}
                </PressableScale>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <LanguageToggle />
        <PressableScale
          onPress={() => {
            close();
            void signOut('user');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('mobile.signout')}
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        >
          <Icon name="logout" size={iconSize.md} color="danger" />
          <ThemedText variant="label" weight="semibold" color="danger" style={styles.signOutText}>
            {t('mobile.signout')}
          </ThemedText>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

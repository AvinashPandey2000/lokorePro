import { env } from '@/core/config/env';
import { PortalSettings } from '@/features/provider/components/PortalSettings';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Switch, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { getPushPermission, requestPushPermission } from '@/core/notifications/notifications';
import type { PermissionState } from '@/core/notifications/notifications';
import { useSettings, useUpdateSetting } from '@/features/settings/hooks';
import type { SettingKind } from '@/features/settings/api/settingsService';
import { getAppVersion, getBuildNumber } from '@/utils/appVersion';
import { makeStyles, useTheme } from '@/theme';

const useStyles = makeStyles((theme) => ({
  push: { gap: theme.spacing.md },
  pushOn: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  pushOnText: { flex: 1 },
  group: { paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.lg },
  groupHead: {
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
}));

/**
 * Push permission, explained before the system prompt (DESIGN_RULES §9): the
 * prompt only appears after the user taps Enable; once denied, only Settings
 * can change it, so we offer that instead of re-prompting.
 */
function PushPermissionCard() {
  const styles = useStyles();
  const { t } = useLocale();
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getPushPermission().then((state) => {
      if (!cancelled) setPermission(state);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!permission) return null;

  const granted = permission.status === 'granted';
  const blocked = permission.status === 'denied' && !permission.canAskAgain;
  return (
    <Card style={styles.push}>
      <ThemedText variant="title" accessibilityRole="header">
        {t('notifications.permissionTitle')}
      </ThemedText>
      <ThemedText variant="label" weight="regular" color="textMuted">
        {blocked ? t('notifications.permissionBlocked') : t('notifications.permissionWhy')}
      </ThemedText>
      {granted ? (
        <View style={styles.pushOn} accessibilityLiveRegion="polite">
          <Icon name="checkCircle" size={20} color="primaryStrong" />
          <ThemedText variant="label" weight="semibold" color="primaryStrong" style={styles.pushOnText}>
            {t('notifications.enabled')}
          </ThemedText>
        </View>
      ) : blocked ? (
        <Button title={t('notifications.openSettings')} variant="secondary" size="compact" onPress={() => void Linking.openSettings()} />
      ) : (
        <Button
          title={t('notifications.enable')}
          size="compact"
          loading={requesting}
          onPress={async () => {
            setRequesting(true);
            setPermission(await requestPushPermission());
            setRequesting(false);
          }}
        />
      )}
    </Card>
  );
}

export default function SettingsScreen() {
  if (env.authMode === 'live') return (
    <PortalSettings>
      <PushPermissionCard />
    </PortalSettings>
  );
  return <MockSettingsScreen />;
}

function MockSettingsScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { t, pick } = useLocale();
  const settings = useSettings();
  const update = useUpdateSetting();

  const toggle = (kind: SettingKind, key: string, label: string, on: boolean) => (
    <Switch
      value={on}
      accessibilityLabel={label}
      onValueChange={(value) => update.mutate({ kind, key, on: value })}
      trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
    />
  );

  return (
    <AppShellScreen title={t('mobile.titleSettings')} subtitle={t('settings.subtitle')} onBack={() => router.back()}>
      <PushPermissionCard />
      <QueryState query={settings} layout="settings">
        {(data) => (
          <>
            <Card padded={false} style={styles.group}>
              <View style={styles.groupHead}>
                <ThemedText variant="title" accessibilityRole="header">
                  {t('mobile.settingsPrefs')}
                </ThemedText>
              </View>
              {data.prefs.map((pref, index) => (
                <ListRow
                  key={pref.key}
                  title={pick(pref.label)}
                  subtitle={pick(pref.desc)}
                  last={index === data.prefs.length - 1}
                  trailing={toggle('prefs', pref.key, pick(pref.label), pref.on)}
                />
              ))}
            </Card>
            <Card padded={false} reveal={1} style={styles.group}>
              <View style={styles.groupHead}>
                <ThemedText variant="title" accessibilityRole="header">
                  {t('mobile.settingsDelegation')}
                </ThemedText>
                <ThemedText variant="caption" color="textMuted">
                  {t('settings.delegationHint')}
                </ThemedText>
              </View>
              {data.delegations.map((row, index) => (
                <ListRow
                  key={row.key}
                  title={row.center}
                  subtitle={pick(row.scope)}
                  last={index === data.delegations.length - 1}
                  trailing={toggle('delegations', row.key, row.center, row.on)}
                />
              ))}
            </Card>
          </>
        )}
      </QueryState>
      <ThemedText variant="caption" color="textSubtle" align="center">
        {t('settings.version', { version: getAppVersion(), build: getBuildNumber() })}
      </ThemedText>
    </AppShellScreen>
  );
}

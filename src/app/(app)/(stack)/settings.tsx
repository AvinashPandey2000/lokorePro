import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Switch } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { getPushPermission, requestPushPermission } from '@/core/notifications/notifications';
import type { PermissionState } from '@/core/notifications/notifications';
import { useSettings, useUpdateSetting } from '@/features/settings/hooks';
import type { SettingKind } from '@/features/settings/api/settingsService';
import { getAppVersion, getBuildNumber } from '@/utils/appVersion';
import { useTheme } from '@/theme';

/**
 * Push permission, explained before the system prompt (DESIGN_RULES §9): the
 * prompt only appears after the user taps Enable; once denied, only Settings
 * can change it, so we offer that instead of re-prompting.
 */
function PushPermissionCard() {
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

  if (!permission || permission.status === 'granted') {
    return permission ? <Banner tone="success" message={t('notifications.enabled')} /> : null;
  }

  const blocked = permission.status === 'denied' && !permission.canAskAgain;
  return (
    <Card elevated>
      <SectionHeader title={t('notifications.permissionTitle')} subtitle={blocked ? t('notifications.permissionBlocked') : t('notifications.permissionWhy')} />
      {blocked ? (
        <Button title={t('notifications.openSettings')} variant="secondary" onPress={() => void Linking.openSettings()} />
      ) : (
        <Button
          title={t('notifications.enable')}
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
  const theme = useTheme();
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
      <QueryState query={settings}>
        {(data) => (
          <>
            <Card elevated>
              <SectionHeader title={t('mobile.settingsPrefs')} />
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
            <Card elevated>
              <SectionHeader title={t('mobile.settingsDelegation')} subtitle={t('settings.delegationHint')} />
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

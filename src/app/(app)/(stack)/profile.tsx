import { env } from '@/core/config/env';
import { ProfileSummary } from '@/features/provider/components/ProfileSummary';
import { PortalProfile } from '@/features/provider/components/Portal';
import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useAvailability, useProviderIdentity, useProviderProfile, useUpdateProviderProfile } from '@/features/provider/hooks';
import { iconSize, makeStyles, useTheme } from '@/theme';

/** Checklist rows are compact (design: 32pt) — they are read-only status lines. */
const CHECK_ROW_HEIGHT = 32;

const useStyles = makeStyles((theme) => ({
  strength: { gap: theme.spacing.md },
  strengthHead: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: theme.spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: CHECK_ROW_HEIGHT },
  checkLabel: { flex: 1, minWidth: 0 },
  section: { gap: theme.spacing.lg },
  visibility: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  visibilityText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
}));

export default function ProfileScreen() {
  return env.authMode === 'live' ? <PortalProfile /> : <MockProfileScreen />;
}

function MockProfileScreen() {
  const styles = useStyles();
  const theme = useTheme();
  const { t, pick } = useLocale();
  const identity = useProviderIdentity().data;
  const profile = useProviderProfile();
  const update = useUpdateProviderProfile();
  const { available, toggle } = useAvailability();
  // Only edited fields are held locally; untouched ones show the server value.
  const [edits, setEdits] = useState<Record<string, string>>({});

  const save = () =>
    update.mutate(edits, {
      onSuccess: () => {
        setEdits({});
        showToast({ tone: 'success', title: t('mobile.profileSaved') });
      },
      onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
    });

  return (
    <AppShellScreen
      title={t('mobile.titleProfile')}
      subtitle={profile.data ? t('profile.complete', { pct: profile.data.strength }) : undefined}
      onBack={() => router.back()}
    >
      {identity ? <ProfileSummary name={identity.userName} subtitle={pick(identity.specialty)} /> : null}
      <QueryState query={profile} layout="profile">
        {(data) => (
          <>
            <Card style={styles.strength}>
              <View style={styles.strengthHead}>
                <ThemedText variant="title" accessibilityRole="header">
                  {t('mobile.dashProfileStrength')}
                </ThemedText>
                <ThemedText weight="bold" color="primary">{`${data.strength}%`}</ThemedText>
              </View>
              <ProgressBar pct={data.strength} accessibilityLabel={t('mobile.dashProfileStrength')} />
              {data.checklist.map((item) => (
                <View key={item.label[1]} style={styles.checkRow}>
                  <Icon name={item.done ? 'checkCircle' : 'circle'} filled={item.done} size={iconSize.md} color={item.done ? 'primary' : 'borderStrong'} />
                  <ThemedText color={item.done ? 'text' : 'textMuted'} style={styles.checkLabel}>
                    {pick(item.label)}
                  </ThemedText>
                </View>
              ))}
            </Card>
            <Card reveal={1} style={styles.section}>
              <ThemedText variant="title" accessibilityRole="header">
                {t('mobile.profileDetails')}
              </ThemedText>
              {data.details.map((field) => (
                <TextField
                  key={field.key}
                  label={pick(field.label)}
                  value={edits[field.key] ?? field.value}
                  onChangeText={(value) => setEdits((current) => ({ ...current, [field.key]: value }))}
                  multiline={field.multiline}
                />
              ))}
            </Card>
            <Card reveal={2} style={styles.section}>
              <ThemedText variant="title" accessibilityRole="header">
                {t('mobile.profileContact')}
              </ThemedText>
              {data.contact.map((field) => (
                <TextField
                  key={field.key}
                  label={pick(field.label)}
                  value={edits[field.key] ?? field.value}
                  onChangeText={(value) => setEdits((current) => ({ ...current, [field.key]: value }))}
                  keyboardType={field.key === 'email' ? 'email-address' : field.key === 'phone' ? 'phone-pad' : 'default'}
                  autoCapitalize={field.key === 'email' ? 'none' : 'sentences'}
                  autoComplete={field.key === 'email' ? 'email' : field.key === 'phone' ? 'tel' : undefined}
                />
              ))}
              <Button title={t('mobile.profileSave')} onPress={save} loading={update.isPending} disabled={Object.keys(edits).length === 0} />
            </Card>
          </>
        )}
      </QueryState>
      <Card reveal={3} style={styles.visibility}>
        <View style={styles.visibilityText}>
          <ThemedText variant="title" accessibilityRole="header">
            {t('mobile.profileVisibility')}
          </ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {t('profile.visibilityHint')}
          </ThemedText>
        </View>
        <Switch
          value={available}
          onValueChange={toggle}
          accessibilityLabel={t('mobile.profileVisibility')}
          trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
        />
      </Card>
    </AppShellScreen>
  );
}

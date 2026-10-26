import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { QueryState } from '@/components/QueryState';
import { SectionHeader } from '@/components/SectionHeader';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { AvailabilityToggle } from '@/features/provider/components/AvailabilityToggle';
import { useProviderIdentity, useProviderProfile, useUpdateProviderProfile } from '@/features/provider/hooks';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  identity: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  identityText: { flex: 1, minWidth: 0 },
  fields: { gap: theme.spacing.md },
  checklist: { gap: theme.spacing.sm, marginTop: theme.spacing.md },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
}));

export default function ProfileScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const identity = useProviderIdentity().data;
  const profile = useProviderProfile();
  const update = useUpdateProviderProfile();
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
      subtitle={identity ? `${pick(identity.specialty)} · ${pick(identity.experience)}` : undefined}
      onBack={() => router.back()}
    >
      <Card elevated style={styles.identity}>
        <Avatar name={identity?.userName} initials={identity?.initials} size={56} />
        <View style={styles.identityText}>
          <ThemedText variant="title">{identity?.userName ?? ' '}</ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {identity ? `${pick(identity.specialty)} · ${pick(identity.experience)}` : ' '}
          </ThemedText>
        </View>
      </Card>
      <QueryState query={profile}>
        {(data) => (
          <>
            <Card elevated>
              <SectionHeader title={t('mobile.profileDetails')} />
              <View style={styles.fields}>
                {data.details.map((field) => (
                  <TextField
                    key={field.key}
                    label={pick(field.label)}
                    value={edits[field.key] ?? field.value}
                    onChangeText={(value) => setEdits((current) => ({ ...current, [field.key]: value }))}
                    multiline={field.multiline}
                  />
                ))}
              </View>
            </Card>
            <Card elevated>
              <SectionHeader title={t('mobile.profileContact')} />
              <View style={styles.fields}>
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
              </View>
            </Card>
            <Card elevated>
              <SectionHeader title={t('mobile.dashProfileStrength')} subtitle={`${data.strength}%`} />
              <ProgressBar pct={data.strength} accessibilityLabel={t('mobile.dashProfileStrength')} />
              <View style={styles.checklist}>
                {data.checklist.map((item) => (
                  <View key={item.label[1]} style={styles.checkRow}>
                    <Icon name={item.done ? 'checkCircle' : 'activity'} filled={item.done} size={18} color={item.done ? 'primary' : 'textSubtle'} />
                    <ThemedText color={item.done ? 'text' : 'textMuted'}>{pick(item.label)}</ThemedText>
                  </View>
                ))}
              </View>
            </Card>
          </>
        )}
      </QueryState>
      <Card elevated>
        <SectionHeader title={t('mobile.profileVisibility')} subtitle={t('profile.visibilityHint')} />
        <AvailabilityToggle showHint={false} />
      </Card>
    </AppShellScreen>
  );
}

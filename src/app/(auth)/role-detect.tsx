import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { useProviderIdentity } from '@/features/provider/hooks';
import { useSession } from '@/features/session/useSession';
import { avatarSize, makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.lg },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  idText: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.md, paddingVertical: theme.spacing.md },
  divider: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  value: { flexShrink: 1 },
  card: { gap: theme.spacing.md },
}));

/** "Account recognised" — confirms who is signing in before entering the app. */
export default function RoleDetectScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const { pendingSession } = useAuthFlow();
  const { signIn } = useSession();
  const identity = useProviderIdentity();
  const [entering, setEntering] = useState(false);

  const enter = async () => {
    if (entering) return;
    setEntering(true);
    // Route guards react to the session status and move to the app shell.
    await signIn(pendingSession ?? { token: null, userId: null });
  };

  if (identity.isError) {
    return (
      <AuthScreen>
        <ErrorState error={identity.error} onRetry={() => void identity.refetch()} retrying={identity.isFetching} />
      </AuthScreen>
    );
  }

  const id = identity.data;
  const rows = id
    ? [
        { key: t('auth.detectSpecialty'), value: pick(id.specialty) },
        { key: t('mobile.detectOrg'), value: id.orgLabel },
        { key: t('mobile.detectSites'), value: pick(id.sitesLabel) },
      ]
    : [];

  return (
    <AuthScreen>
      <View style={styles.body}>
        <ThemedText variant="label" color="primary">
          {t('mobile.detectHeading')}
        </ThemedText>
        <Card elevated style={styles.card}>
          <View style={styles.idRow}>
            <Avatar name={id?.userName} initials={id?.initials} size={avatarSize.lg} />
            <View style={styles.idText}>
              <ThemedText variant="title">{id?.userName ?? ' '}</ThemedText>
              <ThemedText variant="caption" color="textMuted">
                {id?.userMail ?? ' '}
              </ThemedText>
            </View>
          </View>
          <View>
            {rows.map((row, index) => (
              <View key={row.key} style={[styles.row, index < rows.length - 1 && styles.divider]}>
                <ThemedText variant="caption" color="textMuted">
                  {row.key}
                </ThemedText>
                <ThemedText weight="semibold" align="right" style={styles.value}>
                  {row.value}
                </ThemedText>
              </View>
            ))}
          </View>
          {id ? <Badge label={id.portalTag} tone="brand" /> : null}
        </Card>
        <ThemedText color="textMuted">{t('auth.detectNote')}</ThemedText>
        <Button title={t('mobile.continue')} onPress={() => void enter()} loading={entering || identity.isPending} />
      </View>
    </AuthScreen>
  );
}

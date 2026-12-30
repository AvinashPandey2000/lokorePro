import { useState } from 'react';
import { View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
import { AuthScreen } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorState } from '@/components/ErrorState';
import { Icon } from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { useAuthFlow } from '@/features/auth/authFlow';
import { useProviderIdentity } from '@/features/provider/hooks';
import { useSession } from '@/features/session/useSession';
import { avatarSize, makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  // Grows on the full-height phone card so the CTA sits in the thumb zone.
  body: { flexGrow: 1, gap: theme.spacing.md },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  idText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  details: { paddingVertical: theme.spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    marginHorizontal: theme.spacing.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  key: { flex: 1, minWidth: 0 },
  value: { flexShrink: 1 },
  action: { marginTop: 'auto', paddingTop: theme.spacing.lg },
}));

interface DetectRow {
  icon: IconName;
  key: string;
  value: string;
}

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

  if (identity.isPending) {
    return (
      <AuthScreen title={t('mobile.detectHeading')} subtitle={t('auth.detectNote')}>
        <SkeletonList layout="profile" />
      </AuthScreen>
    );
  }

  const id = identity.data;
  const rows: DetectRow[] = id
    ? [
        { icon: 'stethoscope', key: t('mobile.detectRole'), value: t('mobile.roleProvider') },
        { icon: 'medicalBag', key: t('auth.detectSpecialty'), value: pick(id.specialty) },
        { icon: 'building', key: t('mobile.detectOrg'), value: id.orgLabel },
        { icon: 'mapPin', key: t('mobile.detectSites'), value: pick(id.sitesLabel) },
      ]
    : [];

  return (
    <AuthScreen title={t('mobile.detectHeading')} subtitle={t('auth.detectNote')}>
      <View style={styles.body}>
        <Card>
          <View style={styles.idRow}>
            <Avatar name={id?.userName} initials={id?.initials} size={avatarSize.lg} />
            <View style={styles.idText}>
              <ThemedText variant="title">{id?.userName ?? ' '}</ThemedText>
              <ThemedText variant="label" weight="regular" color="textMuted">
                {id?.userMail ?? ' '}
              </ThemedText>
            </View>
          </View>
        </Card>
        {rows.length > 0 ? (
          <Card reveal={1} padded={false} style={styles.details}>
            {rows.map((row, index) => (
              <View key={row.key} style={[styles.row, index > 0 && styles.divider]}>
                <Icon name={row.icon} size={20} color="primary" />
                <ThemedText variant="label" weight="regular" color="textMuted" style={styles.key}>
                  {row.key}
                </ThemedText>
                <ThemedText weight="semibold" align="right" style={styles.value}>
                  {row.value}
                </ThemedText>
              </View>
            ))}
          </Card>
        ) : null}
        <View style={styles.action}>
          <Button title={t('mobile.continue')} onPress={() => void enter()} loading={entering} />
        </View>
      </View>
    </AuthScreen>
  );
}

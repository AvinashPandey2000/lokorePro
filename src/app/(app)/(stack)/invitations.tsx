import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { SubTabs } from '@/components/SubTabs';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useInvitations, useRespondToInvitation } from '@/features/invitations/hooks';
import type { InvitationResponse, InvitationState } from '@/features/invitations/api/invitationsService';
import { avatarSize, makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  chrome: { paddingHorizontal: theme.spacing.lg },
  card: { gap: theme.spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grow: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
}));

export default function InvitationsScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const invitations = useInvitations();
  const respond = useRespondToInvitation();
  const [tab, setTab] = useState<InvitationState>('incoming');
  const buckets = invitations.data;

  const answer = (id: string, response: InvitationResponse) =>
    respond.mutate(
      { id, response },
      {
        onSuccess: () => showToast({ tone: 'success', title: t(response === 'accepted' ? 'mobile.inviteAcceptedToast' : 'mobile.inviteDeclinedToast') }),
        onError: () => showToast({ tone: 'danger', title: t('errors.actionFailed') }),
      },
    );

  return (
    <AppShellScreen
      title={t('mobile.titleInvitations')}
      subtitle={buckets ? t('invitations.pendingCount', { count: buckets.incoming.length }) : undefined}
      onBack={() => router.back()}
      chrome={
        <View style={styles.chrome}>
          <SubTabs
            tabs={[
              { key: 'incoming', label: t('mobile.inviteIncoming'), count: buckets?.incoming.length },
              { key: 'accepted', label: t('mobile.inviteAccepted'), count: buckets?.accepted.length },
              { key: 'declined', label: t('mobile.inviteDeclined'), count: buckets?.declined.length },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
      }
    >
      <QueryState query={invitations}>
        {(data) =>
          data[tab].length === 0 ? (
            <Card elevated>
              <EmptyState icon="mail" title={t('mobile.emptyInvites')} />
            </Card>
          ) : (
            data[tab].map((invite, index) => {
              const pending = respond.isPending && respond.variables?.id === invite.id;
              return (
                <Card key={invite.id} elevated reveal={index} style={styles.card}>
                  <View style={styles.head}>
                    <Avatar initials={invite.ini} size={avatarSize.lg} />
                    <View style={styles.headText}>
                      <ThemedText variant="title">{invite.center}</ThemedText>
                      <ThemedText variant="caption" color="textMuted">
                        {t('invitations.invitesYouAs', { role: pick(invite.role), site: pick(invite.site) })}
                      </ThemedText>
                    </View>
                  </View>
                  <MetaText icon="clock" color="textBody">
                    {pick(invite.meta)}
                  </MetaText>
                  {invite.state === 'incoming' ? (
                    <View style={styles.actions}>
                      <View style={styles.grow}>
                        <Button title={t('mobile.accept')} disabled={pending} onPress={() => answer(invite.id, 'accepted')} />
                      </View>
                      <View style={styles.grow}>
                        <Button title={t('mobile.decline')} variant="secondary" disabled={pending} onPress={() => answer(invite.id, 'declined')} />
                      </View>
                    </View>
                  ) : (
                    <Badge
                      label={invite.state === 'accepted' ? t('invitations.accepted') : t('invitations.declined')}
                      tone={invite.state === 'accepted' ? 'success' : 'danger'}
                      icon={invite.state === 'accepted' ? 'checkCircle' : 'close'}
                    />
                  )}
                </Card>
              );
            })
          )
        }
      </QueryState>
    </AppShellScreen>
  );
}

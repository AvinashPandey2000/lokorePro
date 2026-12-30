import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/theme';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { Checkbox } from '@/components/Checkbox';
import { QueryState } from '@/components/QueryState';
import { TextField } from '@/components/TextField';
import { ThemedText } from '@/components/ThemedText';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { APP_ERROR_MESSAGE_KEYS, toAppError } from '@/core/api/appError';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import type { LocalePair } from '@/core/i18n';
import { useVisitStyles } from '@/features/appointments/components/VisitFacts';
import { uuid } from '@/features/provider/api/validation';
import { AssociationRights, AssociationSchedule } from '@/features/schedule/components/AssociationSchedule';
import { useIsOnline } from '@/hooks/useIsOnline';
import { saveFeedback } from '@/utils/haptics';
import { emailValid, phoneValid, pageSize } from '../api/management';
import type { Entry, Account, Section, Change, Status } from '../api/management';
import { useAccount, useEntries, useEntry, useLookup, useChange, useSites } from '../managementHooks';

const labels: Record<Entry['status'], LocalePair> = {
  PENDING: ['En attente', 'Pending'],
  ACCEPTED: ['Acceptée', 'Accepted'],
  DECLINED: ['Refusée', 'Declined'],
  EXPIRED: ['Expirée', 'Expired'],
  CANCELLED: ['Annulée', 'Cancelled'],
  ACTIVE: ['Actif', 'Active'],
  SUSPENDED: ['Suspendu', 'Suspended'],
  REMOVED: ['Retiré', 'Removed'],
};
type Action = (input: Change, title: string, warning?: boolean, item?: Entry) => void;
type FormProps = { account: Account; review: Action };

function Summary({ item }: { item: Entry }) {
  const { pick } = useLocale();
  return (
    <>
      <ThemedText variant="title">
        {item.kind === 'invitations' ? item.email || item.id : item.name || item.providerId}
      </ThemedText>
      <ThemedText>{item.center || pick(['Centre', 'Centre']) + ' · ' + item.centerId}</ThemedText>
      <ThemedText color="textMuted">
        {[
          item.kind === 'invitations'
            ? item.outgoing
              ? pick(['Envoyée', 'Sent'])
              : pick(['Reçue', 'Received'])
            : '',
          pick(labels[item.status]),
          item.date,
        ]
          .filter(Boolean)
          .join(' · ')}
      </ThemedText>
    </>
  );
}

function Invite({ account, review }: FormProps) {
  const { pick, t } = useLocale();
  const [value, set] = useState('');
  const [email, setEmail] = useState('');
  const lookup = useLookup(account);
  const online = useIsOnline();
  const style = useVisitStyles();
  const contact = value.trim();
  const address = lookup.data?.email ?? (emailValid(contact) ? contact : email.trim());
  const send = pick(['Envoyer l’invitation', 'Send invitation']);
  return (
    <Card style={style.group}>
      <TextField
        label={pick(['E-mail ou téléphone', 'Email or phone'])}
        value={value}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!lookup.isPending}
        onChangeText={v => {
          set(v);
          setEmail('');
          lookup.reset();
        }}
      />
      <Button
        title={pick(['Rechercher', 'Look up provider'])}
        loading={lookup.isPending}
        disabled={!online || (!emailValid(contact) && !phoneValid(contact))}
        onPress={() => lookup.mutate(contact)}
      />
      {lookup.isError ? <Banner message={t(APP_ERROR_MESSAGE_KEYS[toAppError(lookup.error).kind])} /> : null}
      {lookup.isSuccess ? (
        <>
          <Banner
            tone="info"
            message={
              lookup.data
                ? lookup.data.name || lookup.data.email
                : pick(['Aucun compte trouvé.', 'No account found.'])
            }
          />
          {lookup.data === null && phoneValid(contact) ? (
            <TextField
              label="Email"
              value={email}
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
            />
          ) : (
            <ThemedText>{address}</ThemedText>
          )}
          <Button
            title={send}
            disabled={!online || !emailValid(address)}
            onPress={() =>
              review(
                {
                  action: 'invite',
                  email: address,
                  existing: !!lookup.data,
                  phone: phoneValid(contact) ? contact : undefined,
                },
                send + ' · ' + address,
              )
            }
          />
        </>
      ) : null}
    </Card>
  );
}

type Association = Extract<Entry, { kind: 'associations' }>;
function Sites({ account, item, review }: FormProps & { item: Association }) {
  const { pick } = useLocale();
  const sites = useSites(account, item.centerId);
  const [selected, set] = useState(item.siteIds ?? []);
  const title = pick(['Remplacer les sites', 'Replace sites']);
  return (
    <QueryState query={sites} layout="choices">
      {rows => (
        <>
          <Banner
            tone="warning"
            message={pick([
              'La sélection remplacera tous les sites associés.',
              'This selection replaces all assigned sites.',
            ])}
          />
          {rows.map(site => (
            <Checkbox
              key={site.id}
              label={site.name}
              checked={selected.includes(site.id)}
              onChange={on => set(on ? [...selected, site.id] : selected.filter(id => id !== site.id))}
            />
          ))}
          {rows.length ? (
            <Button
              title={title}
              disabled={!selected.length || selected.some(id => !rows.some(row => row.id === id))}
              onPress={() =>
                review(
                  { action: 'sites', id: item.id, siteIds: selected },
                  title +
                    ' · ' +
                    rows
                      .filter(row => selected.includes(row.id))
                      .map(row => row.name)
                      .join(', '),
                  true,
                )
              }
            />
          ) : (
            <ThemedText>{pick(['Aucun site', 'No sites'])}</ThemedText>
          )}
        </>
      )}
    </QueryState>
  );
}
function AssociationEditor({ item, account, review }: FormProps & { item: Association }) {
  const { pick } = useLocale();
  const [visible, setVisible] = useState(item.visible === true);
  const [delegated, setDelegated] = useState(item.delegation === 'FRONT_DESK');
  const [sites, open] = useState(false);
  const [panel, setPanel] = useState<'rights' | 'schedule' | null>(null);
  const scope = { associationId: item.id, accountId: account.id };
  const actions: Status[] = item.status === 'ACTIVE' ? ['SUSPENDED', 'REMOVED'] : ['ACTIVE', 'REMOVED'];
  const titles: Record<Status, string> = {
    ACTIVE: pick(['Réactiver', 'Reactivate']),
    SUSPENDED: pick(['Suspendre', 'Suspend']),
    REMOVED: pick(['Retirer du centre', 'Remove from centre']),
  };
  const save = pick(['Enregistrer la visibilité', 'Save visibility']);
  if (item.status === 'REMOVED') return null;
  return (
    <>
      {typeof item.visible === 'boolean' &&
      (item.delegation === 'NONE' || item.delegation === 'FRONT_DESK') ? (
        <>
          <Checkbox
            label={pick(['Visibilité publique', 'Public visibility'])}
            checked={visible}
            onChange={setVisible}
          />
          <Checkbox
            label={pick(['Déléguer le calendrier à l’accueil', 'Delegate calendar to reception'])}
            checked={delegated}
            onChange={setDelegated}
          />
          <Button
            title={save}
            disabled={visible === item.visible && delegated === (item.delegation === 'FRONT_DESK')}
            onPress={() => review({ action: 'visibility', id: item.id, visible, delegated }, save)}
          />
        </>
      ) : null}
      {sites ? (
        <Sites item={item} account={account} review={review} />
      ) : (
        <Button
          variant="secondary"
          title={pick(['Modifier les sites', 'Edit sites'])}
          onPress={() => open(true)}
        />
      )}
      {panel === 'rights' ? (
        <AssociationRights scope={scope} />
      ) : (
        <Button
          variant="secondary"
          title={pick(['Gérer les autorisations', 'Manage permissions'])}
          onPress={() => setPanel('rights')}
        />
      )}
      {panel === 'schedule' ? (
        <AssociationSchedule scope={scope} canEditCalendar canConfigureServices />
      ) : (
        <Button
          variant="secondary"
          title={pick(['Horaires, absences et services', 'Hours, absences and services'])}
          onPress={() => setPanel('schedule')}
        />
      )}
      {actions.map(status => (
        <Button
          key={status}
          variant={status === 'REMOVED' ? 'dangerSoft' : 'secondary'}
          title={titles[status]}
          onPress={() =>
            review({ action: 'status', id: item.id, status }, titles[status], status !== 'ACTIVE')
          }
        />
      ))}
    </>
  );
}
function Detail({ account, section, id, review }: { section: Section; id: string } & FormProps) {
  const query = useEntry(account, section, id);
  const { pick } = useLocale();
  const styles = useVisitStyles();
  return (
    <QueryState query={query} layout="list">
      {item => (
        <Card style={styles.group}>
          <Summary item={item} />
          {query.isFetching || query.isError ? (
            <Button
              title={pick(['Actualiser', 'Refresh'])}
              loading={query.isFetching}
              onPress={() => void query.refetch()}
            />
          ) : item.kind === 'associations' ? (
            <AssociationEditor
              account={account}
              item={item}
              review={(input, title, warning) => review(input, title, warning, item)}
            />
          ) : (
            <>
              {item.notes ? <ThemedText>{item.notes}</ThemedText> : null}
              {item.history.length ? (
                <ThemedText variant="title">{pick(['Historique', 'History'])}</ThemedText>
              ) : null}
              {item.history.map((event, i) => (
                <ThemedText key={i}>{event}</ThemedText>
              ))}
              {item.status === 'PENDING'
                ? (item.outgoing ? (['remind', 'cancel'] as const) : (['accept', 'decline'] as const)).map(
                    action => {
                      const title = {
                        accept: pick(['Accepter', 'Accept']),
                        decline: pick(['Refuser', 'Decline']),
                        remind: pick(['Relancer', 'Send reminder']),
                        cancel: pick(['Annuler l’invitation', 'Cancel invitation']),
                      }[action];
                      const warning = action === 'decline' || action === 'cancel';
                      return (
                        <Button
                          key={action}
                          title={title}
                          variant={warning ? 'dangerSoft' : 'primary'}
                          onPress={() => review({ action, id }, title, warning, item)}
                        />
                      );
                    },
                  )
                : null}
            </>
          )}
        </Card>
      )}
    </QueryState>
  );
}
function Directory({
  account,
  section,
  open,
}: {
  account: Account;
  section: Section;
  open: (id: string) => void;
}) {
  const { pick } = useLocale();
  const [page, set] = useState(1);
  const [id, typeId] = useState('');
  const query = useEntries(account, section, page);
  const style = useVisitStyles();
  return (
    <>
      {section === 'invitations' ? (
        account.admin ? (
          <Button title={pick(['Inviter un professionnel', 'Invite provider'])} onPress={() => open('new')} />
        ) : (
          <Card style={style.controls}>
            <SectionHeader
              title={pick(['Ouvrir une invitation', 'Open an invitation'])}
              subtitle={pick([
                'Collez l’identifiant reçu de votre centre.',
                'Paste the invitation ID from your center.',
              ])}
            />
            <TextField
              label={pick(['Identifiant de l’invitation', 'Invitation ID'])}
              leftIcon="mail"
              value={id}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              onChangeText={typeId}
              error={
                id.trim() && !uuid(id.trim())
                  ? pick(['Vérifiez l’identifiant de l’invitation.', 'Check the invitation ID.'])
                  : null
              }
            />
            <Button
              iconRight="arrowRight"
              title={pick(['Ouvrir l’invitation', 'Open invitation'])}
              disabled={!uuid(id.trim())}
              onPress={() => open(id.trim())}
            />
          </Card>
        )
      ) : null}
      <QueryState query={query} layout="list">
        {data => (
          <>
            {!data.items.length ? (
              <Card padded={false}>
                <EmptyState
                  icon={section === 'invitations' ? 'mail' : 'medicalHome'}
                  title={
                    section === 'invitations'
                      ? pick(['Aucune invitation', 'No invitations'])
                      : pick(['Aucune association', 'No associations'])
                  }
                  message={
                    section === 'invitations'
                      ? pick(['Vos invitations apparaîtront ici.', 'Your invitations will appear here.'])
                      : pick(['Vos associations apparaîtront ici.', 'Your associations will appear here.'])
                  }
                />
              </Card>
            ) : null}
            {data.items.map(item => (
              <Card key={item.id} style={style.compact}>
                <Summary item={item} />
                <Button
                  title={pick(['Voir les détails', 'View details'])}
                  variant="secondary"
                  onPress={() => open(item.id)}
                />
              </Card>
            ))}
            {page > 1 ? (
              <Button variant="ghost" title={pick(['Précédent', 'Previous'])} onPress={() => set(page - 1)} />
            ) : null}
            {page * pageSize < data.total ? (
              <Button variant="ghost" title={pick(['Suivant', 'Next'])} onPress={() => set(page + 1)} />
            ) : null}
          </>
        )}
      </QueryState>
    </>
  );
}
const useWorkspaceStyles = makeStyles(theme => ({
  form: { gap: theme.spacing.lg },
  hidden: { display: 'none' },
}));

function Workspace({ account }: { account: Account }) {
  const { pick, t } = useLocale();
  const [section, setSection] = useState<Section>('invitations');
  const [id, open] = useState('');
  const [pending, set] = useState<{ input: Change; title: string; warning?: boolean; item?: Entry } | null>(
    null,
  );
  const layout = useWorkspaceStyles();
  const change = useChange(account);
  const online = useIsOnline();
  const styles = useVisitStyles();
  const review: Action = (input, title, warning, item) => {
    change.reset();
    set({ input, title, warning, item });
  };
  const back = pick(['Retour', 'Back']);
  const close = () => {
    set(null);
    open('');
    change.reset();
  };
  return (
    <>
      {!online ? <Banner message={t('errors.offlineBanner')} /> : null}
      {id ? (
        <>
          {pending ? (
            <Card style={styles.group}>
              {pending.item ? <Summary item={pending.item} /> : null}
              <ThemedText variant="title">{pending.title}</ThemedText>
              {pending.input.action === 'visibility' ? (
                <ThemedText>
                  {[
                    pending.input.visible
                      ? pick(['Visible au public', 'Public'])
                      : pick(['Masqué', 'Hidden']),
                    pending.input.delegated
                      ? pick(['Accueil', 'Reception'])
                      : pick(['Sans délégation', 'No delegation']),
                  ].join(' · ')}
                </ThemedText>
              ) : null}
              {change.isError ? (
                <Banner
                  message={
                    toAppError(change.error).status === 409
                      ? pick([
                          'Une invitation ou association existe déjà.',
                          'An invitation or association already exists.',
                        ])
                      : t(APP_ERROR_MESSAGE_KEYS[toAppError(change.error).kind])
                  }
                />
              ) : null}
              <Button
                title={back}
                variant="secondary"
                disabled={change.isPending}
                onPress={() => set(null)}
              />
              <Button
                title={pick(['Confirmer', 'Confirm'])}
                variant={pending.warning ? 'destructive' : 'primary'}
                disabled={!online}
                loading={change.isPending}
                onPress={() =>
                  change.mutate(pending.input, saveFeedback(() => {
                    close();
                    showToast({
                      tone: 'success',
                      title: pick(['Modification enregistrée', 'Changes saved']),
                    });
                  }))
                }
              />
            </Card>
          ) : null}
          <View style={pending ? layout.hidden : layout.form}>
            <Button variant="ghost" title={back} onPress={close} />
            {id === 'new' ? (
              <Invite account={account} review={review} />
            ) : (
              <Detail account={account} section={section} id={id} review={review} />
            )}
          </View>
        </>
      ) : (
        <>
          {account.admin ? (
            <UnderlineTabs<Section>
              tabs={[
                { key: 'invitations', label: t('mobile.titleInvitations') },
                { key: 'associations', label: pick(['Associations', 'Associations']) },
              ]}
              value={section}
              onChange={setSection}
            />
          ) : null}
          <Directory key={section} account={account} section={section} open={open} />
        </>
      )}
    </>
  );
}
export function Management() {
  const { t } = useLocale();
  const account = useAccount();
  return (
    <AppShellScreen title={t('mobile.titleInvitations')} onBack={() => router.back()}>
      <QueryState query={account} layout="list">{a => <Workspace key={a.id + String(a.admin)} account={a} />}</QueryState>
    </AppShellScreen>
  );
}

import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Switch, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconTile } from '@/components/IconTile';
import { PressableScale } from '@/components/PressableScale';
import { QueryState } from '@/components/QueryState';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { selectIsSignedIn, useAppSelector } from '@/core/store/hooks';
import { useIsOnline } from '@/hooks/useIsOnline';
import { makeStyles, useTheme } from '@/theme';
import { hapticSelection, saveFeedback } from '@/utils/haptics';

import { permissions } from '../api/portal';
import type { Rights } from '../api/portal';
import { permissionLabels } from '../permissionLabels';
import { useActiveCenter, useRights, useUpdateRights } from '../portalHooks';
import { CenterPage } from './CenterPage';

const groups = [
  {
    icon: 'calendarWeek',
    title: ['Agenda et réservations', 'Calendar & bookings'],
    keys: ['autoApproveBookings', 'canSeeCalendar', 'canEditCalendar', 'canBookAppointments'],
  },
  {
    icon: 'shieldAccount',
    title: ['Soins aux patients', 'Patient care'],
    keys: ['canSeePatientRecords', 'canPrescribe'],
  },
  {
    icon: 'gear',
    title: ['Administration', 'Administration'],
    keys: ['canConfigureServices', 'canSeeBilling'],
  },
] as const;

const useStyles = makeStyles(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.control.inputHeight,
    paddingVertical: theme.spacing.sm,
  },
  line: { borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  label: { flex: 1 },
  footer: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
}));

export function PortalSettings({ children }: { children?: ReactNode }) {
  const scope = useActiveCenter();
  const { t } = useLocale();
  const title = t('mobile.titleSettings');
  return scope.active ? (
    <SettingsForm
      key={scope.active.associationId}
      id={scope.active.associationId}
      scope={scope}
      title={title}
      extra={children}
    />
  ) : (
    <CenterPage scope={scope} title={title} extra={children} />
  );
}

interface Props {
  scope: ReturnType<typeof useActiveCenter>;
  id: string;
  title: string;
  extra?: ReactNode;
}

function SettingsForm({ scope, id, title, extra }: Props) {
  const { t, pick } = useLocale();
  const styles = useStyles();
  const { colors } = useTheme();
  const rights = useRights(id);
  const save = useUpdateRights(id);
  const online = useIsOnline();
  const navigation = useNavigation();
  const signedIn = useAppSelector(selectIsSignedIn);
  const [draft, setDraft] = useState<Rights>({});
  const changes: Rights = {};
  for (const key of permissions) {
    if (draft[key] !== undefined && rights.data?.[key] !== undefined && draft[key] !== rights.data[key])
      changes[key] = draft[key];
  }
  const dirty = Object.keys(changes).length > 0;
  const leave = (proceed: () => void) => {
    if (save.isPending) return;
    if (!dirty) return proceed();
    Alert.alert(
      pick(['Ignorer les modifications ?', 'Discard changes?']),
      pick(['Les modifications de ce centre seront perdues.', 'Your changes for this center will be lost.']),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: pick(['Ignorer', 'Discard']), style: 'destructive', onPress: proceed },
      ],
    );
  };
  usePreventRemove(signedIn && (dirty || save.isPending), ({ data }) =>
    leave(() => navigation.dispatch(data.action)),
  );
  const footer =
    dirty || save.isPending ? (
      <View style={styles.footer}>
        <Banner
          message={
            !online
              ? t('errors.offlineBanner')
              : save.isError
                ? pick([
                    'Échec de l’enregistrement. Réessayez ou contactez le centre.',
                    'Could not save. Try again or contact the center.',
                  ])
                : null
          }
        />
        <Button
          title={pick(['Enregistrer les modifications', 'Save changes'])}
          disabled={!online || !dirty}
          loading={save.isPending}
          onPress={() => {
            if (online && dirty && !save.isPending) save.mutate(changes, saveFeedback(() => setDraft({})));
          }}
        />
      </View>
    ) : null;
  return (
    <CenterPage
      title={title}
      scope={{ ...scope, select: next => leave(() => scope.select(next)) }}
      footer={footer}
      extra={extra}
    >
      <QueryState query={rights} layout="settings">
        {data => (
          <>
            <ThemedText color="textMuted">
              {pick([
                'Ces paramètres s’appliquent uniquement au centre sélectionné.',
                'These settings apply only to the selected center.',
              ])}
            </ThemedText>
            {save.isSuccess ? (
              <Banner tone="success" message={pick(['Paramètres enregistrés', 'Settings saved'])} />
            ) : null}
            {groups.map(group => {
              const keys = group.keys.filter(key => data[key] !== undefined);
              if (!keys.length) return null;
              return (
                <Card key={group.icon}>
                  <View style={styles.row}>
                    <IconTile icon={group.icon} />
                    <ThemedText variant="title" accessibilityRole="header" style={styles.label}>
                      {pick(group.title)}
                    </ThemedText>
                  </View>
                  {keys.map(key => {
                    const label = pick(permissionLabels[key]);
                    const checked = draft[key] ?? data[key] ?? false;
                    return (
                      <PressableScale
                        key={key}
                        style={[styles.row, styles.line]}
                        accessibilityRole="switch"
                        accessibilityLabel={label}
                        accessibilityState={{ checked, disabled: save.isPending }}
                        disabled={save.isPending}
                        onPress={() => {
                          void hapticSelection();
                          save.reset();
                          setDraft(current => {
                            const next = { ...current };
                            if (checked === data[key]) next[key] = !checked;
                            else delete next[key];
                            return next;
                          });
                        }}
                      >
                        <ThemedText style={styles.label}>{label}</ThemedText>
                        <View
                          pointerEvents="none"
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          <Switch
                            value={checked}
                            disabled={save.isPending}
                            trackColor={{ true: colors.primary, false: colors.borderStrong }}
                          />
                        </View>
                      </PressableScale>
                    );
                  })}
                </Card>
              );
            })}
          </>
        )}
      </QueryState>
    </CenterPage>
  );
}

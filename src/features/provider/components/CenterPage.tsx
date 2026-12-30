import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';

import type { useActiveCenter } from '../portalHooks';
import { CenterSwitcher } from './CenterSwitcher';

type Scope = ReturnType<typeof useActiveCenter>;

const useStyles = makeStyles(theme => ({
  pinned: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm },
}));

export function CenterEmpty({ centers }: Pick<Scope, 'centers'>) {
  const { t, pick } = useLocale();
  return (
    <EmptyState
      icon="medicalHome"
      title={pick(['Aucun centre actif', 'No active centers'])}
      message={pick(['Vérifiez votre rattachement au centre.', 'Check your center association.'])}
      action={
        <Button
          title={t('common.retry')}
          loading={centers.isFetching}
          onPress={() => void centers.refetch()}
        />
      }
    />
  );
}

interface Props {
  title: string;
  scope: Scope;
  children?: ReactNode;
  footer?: ReactNode;
  extra?: ReactNode;
}

export function CenterPage({ title, scope, children, footer, extra }: Props) {
  const { height, fontScale } = useWindowDimensions();
  const styles = useStyles();
  const { active, centers, select } = scope;
  const pinned = height >= 640 && fontScale <= 1.3;
  const picker = active ? (
    <View style={pinned && styles.pinned}>
      <CenterSwitcher active={active} centers={centers.data ?? []} select={select} pinned={pinned} />
    </View>
  ) : null;
  return (
    <AppShellScreen
      title={title}
      onBack={() => router.back()}
      chrome={pinned ? picker : null}
      footer={pinned ? footer : null}
    >
      {!pinned ? picker : null}
      <QueryState query={centers} layout="details">{() => (active ? children : <CenterEmpty centers={centers} />)}</QueryState>
      {!pinned ? footer : null}
      {extra}
    </AppShellScreen>
  );
}

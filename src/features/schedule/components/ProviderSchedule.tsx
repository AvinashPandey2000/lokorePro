import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';
import { useAccount } from '@/features/invitations/managementHooks';
import { CenterScope } from '@/features/provider/components/Portal';
import { useRights } from '@/features/provider/portalHooks';

import { AssociationSchedule } from './AssociationSchedule';

function CenterSchedule({ associationId }: { associationId: string }) {
  const account = useAccount();
  const rights = useRights(associationId);
  return (
    <QueryState query={account} layout="schedule">
      {({ id }) => (
        <QueryState query={rights} layout="schedule">
          {data => (
            <AssociationSchedule
              scope={{ associationId, accountId: id }}
              canEditCalendar={!rights.isError && data.canEditCalendar === true}
              canConfigureServices={!rights.isError && data.canConfigureServices === true}
            />
          )}
        </QueryState>
      )}
    </QueryState>
  );
}

export function ProviderSchedule() {
  const { t } = useLocale();
  return (
    <AppShellScreen title={t('mobile.titleSchedule')}>
      <CenterScope layout="schedule">
        {center => <CenterSchedule key={center.associationId} associationId={center.associationId} />}
      </CenterScope>
    </AppShellScreen>
  );
}

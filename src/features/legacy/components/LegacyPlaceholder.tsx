import { router } from 'expo-router';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import type { IconName } from '@/components/Icon';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { useLocale } from '@/core/i18n/useLocale';

/**
 * The first app shell's tab screens (Home, Feed, Reels, Chat, Notifications)
 * were placeholders with no content. They are kept reachable from More so no
 * route is lost; each explains that the feature is not available yet.
 */
export function LegacyPlaceholder({ titleKey, icon }: { titleKey: string; icon: IconName }) {
  const { t } = useLocale();
  return (
    <AppShellScreen title={t(titleKey)} subtitle={t('legacy.sectionTitle')} onBack={() => router.back()}>
      <Card>
        <EmptyState
          icon={icon}
          title={t(titleKey)}
          message={t('legacy.comingSoon')}
          action={<Button title={t('mobile.tabDashboard')} variant="secondary" iconLeft="home" onPress={() => router.navigate('/dashboard')} />}
        />
      </Card>
    </AppShellScreen>
  );
}

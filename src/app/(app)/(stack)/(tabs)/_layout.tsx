import { Tabs } from 'expo-router';

import { LiquidTabBar } from '@/components/shell/LiquidTabBar';
import { useLocale } from '@/core/i18n/useLocale';

/**
 * One binary, one role. Five slots mirroring the provider web portal's primary
 * sections: Dashboard · Appointments · Schedule · Patients · More.
 */
export default function TabsLayout() {
  const { t } = useLocale();
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <LiquidTabBar {...props} />}>
      <Tabs.Screen name="dashboard" options={{ tabBarLabel: t('mobile.tabDashboard') }} />
      <Tabs.Screen name="appointments" options={{ tabBarLabel: t('mobile.tabAppts') }} />
      <Tabs.Screen name="schedule" options={{ tabBarLabel: t('mobile.tabSchedule') }} />
      <Tabs.Screen name="patients" options={{ tabBarLabel: t('mobile.tabPatients') }} />
      <Tabs.Screen name="more" options={{ tabBarLabel: t('mobile.tabMore') }} />
    </Tabs>
  );
}

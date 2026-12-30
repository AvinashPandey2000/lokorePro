import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';

import { LiquidTabBar } from '@/components/shell/LiquidTabBar';
import { useLocale } from '@/core/i18n/useLocale';
import { useTheme } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

export default function TabsLayout() {
  const { t, pick } = useLocale();
  const { colors, typography } = useTheme();
  const tabs = [
    { name: 'dashboard', label: t('mobile.tabDashboard'), sf: { default: 'house', selected: 'house.fill' } },
    { name: 'appointments', label: pick(['RDV', 'Appointment']), sf: 'calendar' },
    { name: 'schedule', label: t('mobile.tabSchedule'), sf: { default: 'clock', selected: 'clock.fill' } },
    { name: 'patients', label: t('mobile.tabPatients'), sf: { default: 'person.2', selected: 'person.2.fill' } },
    { name: 'more', label: t('mobile.tabMore'), sf: { default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' } },
  ] as const;

  // UIKit owns the glass, selection lens and gestures, as in the patient app.
  if (Platform.OS === 'ios') {
    const labels = {
      default: { fontFamily: typography.micro.fontFamily, fontSize: typography.micro.fontSize, color: colors.tabIdle },
      selected: { fontFamily: typography.micro.fontFamily, fontSize: typography.micro.fontSize, color: colors.tabSelected },
    };
    return (
      <NativeTabs
        sidebarAdaptable={false}
        minimizeBehavior="never"
        blurEffect="systemUltraThinMaterial"
        tintColor={colors.tabSelected}
        iconColor={{ default: colors.tabIdle, selected: colors.tabSelected }}
        labelStyle={labels}
      >
        {tabs.map(({ name, label, sf }) => (
          <NativeTabs.Trigger
            key={name}
            name={name}
            testID={`tab-${name}`}
            accessibilityLabel={label}
            disableAutomaticContentInsets
            listeners={({ navigation }) => ({
              tabPress: ({ data }) => {
                if (!data.isPrevented && !navigation.isFocused()) void hapticSelection();
              },
            })}
          >
            <NativeTabs.Trigger.Icon sf={sf} />
            <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    );
  }

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={props => <LiquidTabBar {...props} />}>
      {tabs.map(({ name, label }) => (
        <Tabs.Screen key={name} name={name} options={{ tabBarLabel: label }} />
      ))}
    </Tabs>
  );
}

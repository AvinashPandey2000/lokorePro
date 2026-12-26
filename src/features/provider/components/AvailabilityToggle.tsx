import { Switch, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';

import { useAvailability } from '../hooks';

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  text: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
}));

/** "Available for booking" switch — the same control in the drawer, More and Profile. */
export function AvailabilityToggle({ showHint = true }: { showHint?: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLocale();
  const { available, toggle } = useAvailability();
  const label = available ? t('provider.available') : t('provider.unavailable');
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <ThemedText weight="semibold">{label}</ThemedText>
        {showHint ? (
          <ThemedText variant="caption" color="textMuted">
            {available ? t('provider.availableHint') : t('provider.unavailableHint')}
          </ThemedText>
        ) : null}
      </View>
      <Switch
        value={available}
        onValueChange={toggle}
        accessibilityLabel={t('provider.available')}
        trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
      />
    </View>
  );
}

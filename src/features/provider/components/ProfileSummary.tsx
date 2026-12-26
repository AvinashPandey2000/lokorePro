import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import { avatarSize, makeStyles } from '@/theme';

const useStyles = makeStyles(theme => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
  hero: { backgroundColor: theme.colors.brandDeep, borderColor: theme.colors.brandDeep, padding: theme.spacing.xl },
  details: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
}));

export function ProfileSummary({
  name,
  subtitle,
  active,
}: {
  name: string;
  subtitle?: string;
  active?: boolean;
}) {
  const { pick } = useLocale();
  const styles = useStyles();
  return (
    <Card elevated style={[styles.row, active !== undefined && styles.hero]}>
      <Avatar name={name} size={avatarSize.xl} />
      <View style={styles.details}>
        <ThemedText variant="h2" color={active === undefined ? 'text' : 'onBrand'} accessibilityRole="header">
          {name}
        </ThemedText>
        {subtitle ? (
          <ThemedText color={active === undefined ? 'textMuted' : 'onBrandMuted'} variant="label">
            {subtitle}
          </ThemedText>
        ) : null}
        {active !== undefined ? (
          <Badge
            icon={active ? 'checkCircle' : 'alertCircle'}
            tone={active ? 'success' : 'warning'}
            label={active ? pick(['Actif', 'Active']) : pick(['Suspendu', 'Suspended'])}
          />
        ) : null}
      </View>
    </Card>
  );
}

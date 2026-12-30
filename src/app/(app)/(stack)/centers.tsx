import { env } from '@/core/config/env';
import { PortalCenters } from '@/features/provider/components/Portal';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FluidGrid } from '@/components/FluidGrid';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { MetaText } from '@/components/MetaText';
import { QueryState } from '@/components/QueryState';
import { AppShellScreen } from '@/components/shell/AppShellScreen';
import { ThemedText } from '@/components/ThemedText';
import { showToast } from '@/core/feedback/toast';
import { useLocale } from '@/core/i18n/useLocale';
import { useCenters } from '@/features/centers/hooks';
import { makeStyles } from '@/theme';

const useStyles = makeStyles((theme) => ({
  card: { gap: theme.spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  headText: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing.lg, rowGap: theme.spacing.xs },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
  },
  visibility: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexShrink: 1 },
}));

export default function CentersScreen() {
  return env.authMode === 'live' ? <PortalCenters /> : <MockCentersScreen />;
}

function MockCentersScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const centers = useCenters();

  return (
    <AppShellScreen
      title={t('mobile.titleCenters')}
      subtitle={centers.data ? t('centers.count', { count: centers.data.length }) : undefined}
      onBack={() => router.back()}
    >
      <ThemedText variant="label" weight="regular" color="textMuted">
        {t('centers.intro')}
      </ThemedText>
      <QueryState query={centers} layout="choices">
        {(data) => (
          <FluidGrid phoneCols={1} tabletCols={2}>
            {data.map((center, index) => {
              const visibility = center.visible ? t('centers.visible') : t('centers.hidden');
              return (
                <Card key={center.id} elevated reveal={index} style={styles.card}>
                  <View style={styles.head}>
                    <IconTile icon="medicalHome" size={44} />
                    <View style={styles.headText}>
                      <ThemedText variant="title">{center.name}</ThemedText>
                      <MetaText icon="mapPin">{pick(center.location)}</MetaText>
                    </View>
                    <Badge
                      label={center.status === 'active' ? t('centers.active') : t('centers.pending')}
                      tone={center.status === 'active' ? 'success' : 'warning'}
                      icon={center.status === 'active' ? 'checkCircle' : 'clock'}
                    />
                  </View>
                  <View style={styles.meta}>
                    <ThemedText variant="label" weight="regular" color="textBody">
                      {pick(center.sites)}
                    </ThemedText>
                    <ThemedText variant="label" weight="regular" color="textBody">
                      {t('centers.since', { date: pick(center.since) })}
                    </ThemedText>
                  </View>
                  <View style={styles.foot}>
                    <View style={styles.visibility} accessible accessibilityLabel={`${t('centers.visibility')}: ${visibility}`}>
                      <Icon name={center.visible ? 'eye' : 'eyeOff'} size={20} color="textBody" />
                      <ThemedText variant="label" color="textBody">
                        {visibility}
                      </ThemedText>
                    </View>
                    <Button
                      title={t('mobile.manage')}
                      variant="secondary"
                      size="compact"
                      fullWidth={false}
                      onPress={() => showToast({ tone: 'info', title: t('centers.opening', { name: center.name }) })}
                    />
                  </View>
                </Card>
              );
            })}
          </FluidGrid>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

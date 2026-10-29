import { router } from 'expo-router';
import { View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FluidGrid } from '@/components/FluidGrid';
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
  card: { gap: theme.spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  meta: { flexDirection: 'row', gap: theme.spacing.lg, marginTop: theme.spacing.xs },
  metaCol: { flex: 1, gap: 2 },
  since: { flex: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
}));

export default function CentersScreen() {
  const styles = useStyles();
  const { t, pick } = useLocale();
  const centers = useCenters();

  return (
    <AppShellScreen
      title={t('mobile.titleCenters')}
      subtitle={centers.data ? t('centers.count', { count: centers.data.length }) : undefined}
      onBack={() => router.back()}
    >
      <ThemedText color="textMuted">{t('centers.intro')}</ThemedText>
      <QueryState query={centers}>
        {(data) => (
          <FluidGrid phoneCols={1} tabletCols={2}>
            {data.map((center, index) => (
              <Card key={center.id} elevated reveal={index} style={styles.card}>
                <View style={styles.head}>
                  <IconTile icon="medicalHome" size={40} />
                  <Badge
                    label={center.status === 'active' ? t('centers.active') : t('centers.pending')}
                    tone={center.status === 'active' ? 'success' : 'warning'}
                    icon={center.status === 'active' ? 'checkCircle' : 'clock'}
                  />
                </View>
                <ThemedText variant="title">{center.name}</ThemedText>
                <MetaText icon="mapPin">{pick(center.location)}</MetaText>
                <View style={styles.meta}>
                  <View style={styles.metaCol}>
                    <ThemedText variant="caption" color="textMuted">
                      {t('centers.sites')}
                    </ThemedText>
                    <ThemedText weight="semibold">{pick(center.sites)}</ThemedText>
                  </View>
                  <View style={styles.metaCol}>
                    <ThemedText variant="caption" color="textMuted">
                      {t('centers.visibility')}
                    </ThemedText>
                    <MetaText icon={center.visible ? 'eye' : 'eyeOff'} variant="body" color="text" iconColor="textMuted">
                      {center.visible ? t('centers.visible') : t('centers.hidden')}
                    </MetaText>
                  </View>
                </View>
                <View style={styles.foot}>
                  <MetaText icon="calendar" style={styles.since}>
                    {t('centers.since', { date: pick(center.since) })}
                  </MetaText>
                  <Button
                    title={t('mobile.manage')}
                    variant="secondary"
                    size="compact"
                    fullWidth={false}
                    onPress={() => showToast({ tone: 'info', title: t('centers.opening', { name: center.name }) })}
                  />
                </View>
              </Card>
            ))}
          </FluidGrid>
        )}
      </QueryState>
    </AppShellScreen>
  );
}

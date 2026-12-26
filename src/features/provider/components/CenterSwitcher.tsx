import { useState } from 'react';
import { View } from 'react-native';

import { GlassSurface } from '@/components/GlassSurface';
import { PressableScale } from '@/components/PressableScale';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { OptionList } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { ThemedText } from '@/components/ThemedText';
import { useLocale } from '@/core/i18n/useLocale';
import type { Center } from '@/features/appointments/api/providerService';
import { iconSize, makeStyles } from '@/theme';

import { useActiveCenter } from '../portalHooks';

interface Props {
  compact?: boolean;
  pinned?: boolean;
  active: Center;
  centers: readonly Center[];
  select: (id: string) => void;
}

const useStyles = makeStyles(theme => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  solid: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.borderStrong,
    borderWidth: 1,
  },
  pinned: {
    paddingVertical: theme.spacing.sm,
  },
  pressed: { opacity: theme.opacity.pressed },
  details: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  heading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', columnGap: theme.spacing.sm,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
}));

export function DrawerCenter() {
  const { active, centers, select } = useActiveCenter();
  return active && centers.data && !centers.isError ? (
    <CenterSwitcher compact active={active} centers={centers.data} select={select} />
  ) : null;
}

export function CenterSwitcher({ active, centers, select, pinned = false, compact = false }: Props) {
  const { pick, t } = useLocale();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const multiple = centers.length > 1;
  const label = pick(['Centre actif', 'Active center']);
  const close = () => setOpen(false);
  const content = (
    <>
      <IconTile icon="medicalHome" tone="info" />
      <View style={styles.details}>
        <View style={styles.heading}>
          <ThemedText variant="label" color="textMuted">{label}</ThemedText>
          {multiple ? (
            <View style={styles.action}>
              <ThemedText variant="label" weight="semibold" color="primaryStrong">
                {pick(['Changer', 'Switch'])}
              </ThemedText>
              <Icon name="chevronDown" color="primaryStrong" size={iconSize.sm} />
            </View>
          ) : null}
        </View>
        <ThemedText variant={compact ? 'label' : pinned ? 'body' : 'title'} weight="semibold" accessibilityLiveRegion="polite">{active.centerName}</ThemedText>
      </View>
    </>
  );
  const surface = pinned ? (
    <GlassSurface style={[styles.card, styles.pinned]} testID="home-centre">
      {content}
    </GlassSurface>
  ) : (
    <View style={[styles.card, styles.solid, compact && styles.pinned]}>{content}</View>
  );
  return (
    <>
      {multiple ? (
        <PressableScale
          accessibilityLabel={label + ', ' + active.centerName}
          accessibilityHint={pick(['Changer de centre', 'Switch center'])}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(true)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          {surface}
        </PressableScale>
      ) : surface}
      {multiple && open ? (
        <Sheet visible listBody onClose={close} closeLabel={t('common.close')}
          title={t('mobile.titleCenters') + ' (' + centers.length + ')'}>
          <OptionList
            options={centers.map(center => ({
              value: center.centerId,
              label: center.centerName,
              leading: <Icon name="medicalHome" color={center.centerId === active.centerId ? 'primary' : 'textMuted'} />,
            }))}
            searchable={centers.length > 5}
            isSelected={id => id === active.centerId}
            onToggle={id => {
              if (id !== active.centerId) select(id);
              close();
            }}
          />
        </Sheet>
      ) : null}
    </>
  );
}

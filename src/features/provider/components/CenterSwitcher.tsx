import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { SkeletonList } from '@/components/Skeleton';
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
import { hapticSelection } from '@/utils/haptics';

import { useActiveCenter } from '../portalHooks';

interface Props {
  trailing?: ReactNode;
  compact?: boolean;
  agenda?: boolean;
  pinned?: boolean;
  active: Center;
  centers: readonly Center[];
  select: (id: string) => void;
}

const useStyles = makeStyles(theme => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  homeSelector: {
    flexDirection: 'column', alignItems: 'stretch', gap: theme.spacing.none,
    // Align the caption with the refresh glyph without reserving the whole touch target below it.
    paddingTop: theme.spacing.md, paddingBottom: theme.spacing.sm,
  },
  homeLabels: { flex: 1, minWidth: 0, flexWrap: 'nowrap' },
  homeLabel: { flexShrink: 1 },
  homeHeading: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs,
    paddingRight: theme.control.iconButton, minHeight: theme.iconSize.md,
  },
  refresh: { position: 'absolute', top: 0, right: theme.spacing.sm },
  selector: {
    flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center',
    gap: theme.spacing.md, padding: theme.spacing.md, minHeight: theme.control.iconButton,
  },
  solid: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.borderStrong,
    borderWidth: 1,
  },
  agenda: { padding: theme.spacing.sm, gap: theme.spacing.sm },
  agendaDetails: { gap: 0 },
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
  if (centers.isPending) return <SkeletonList layout="field" />;
  return active && centers.data && !centers.isError ? (
    <CenterSwitcher compact active={active} centers={centers.data} select={select} />
  ) : null;
}

export function CenterSwitcher({ active, centers, select, pinned = false, compact = false, agenda = false, trailing }: Props) {
  const { pick, t } = useLocale();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const multiple = centers.length > 1;
  const home = trailing != null;
  const label = pick(['Centre actif', 'Active center']);
  const close = () => setOpen(false);
  const heading = (
    <View style={[styles.heading, home && styles.homeLabels]}>
      <ThemedText variant={agenda || home ? 'caption' : 'label'} color="textMuted" style={home && styles.homeLabel}>
        {label}
      </ThemedText>
      {multiple ? (
        <View style={styles.action}>
          <ThemedText variant={home ? 'subtext' : 'label'} weight="semibold" color="primaryStrong">
            {pick(['Changer', 'Switch'])}
          </ThemedText>
          <Icon name="chevronDown" color="primaryStrong" size={iconSize.sm} />
        </View>
      ) : null}
    </View>
  );
  const name = (
    <ThemedText variant={agenda || compact || home ? 'label' : 'title'} weight="semibold" accessibilityLiveRegion="polite">
      {active.centerName}
    </ThemedText>
  );
  const content = home ? (
    <>
      <View style={styles.homeHeading} testID="home-center-heading">
        <Icon name="medicalHome" color="primaryStrong" size={iconSize.sm} />
        {heading}
      </View>
      {name}
    </>
  ) : (
    <>
      <IconTile icon="medicalHome" tone="info" size={agenda ? iconSize.xl : undefined} />
      <View style={[styles.details, agenda && styles.agendaDetails]}>{heading}{name}</View>
    </>
  );
  const selectorStyle = [styles.selector, agenda && styles.agenda, (pinned || compact) && styles.pinned, home && styles.homeSelector];
  const row = (
    <>
      {multiple ? (
        <PressableScale
          accessibilityLabel={label + ', ' + active.centerName}
          accessibilityHint={pick(['Changer de centre', 'Switch center'])}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(true)}
          style={({ pressed }) => [selectorStyle, pressed && styles.pressed]}
        >
          {content}
        </PressableScale>
      ) : <View style={selectorStyle}>{content}</View>}
      {home ? <View style={styles.refresh}>{trailing}</View> : null}
    </>
  );
  return (
    <>
      {pinned ? (
        <GlassSurface style={styles.card} testID="home-centre">{row}</GlassSurface>
      ) : (
        <View testID="center-card" style={[styles.card, styles.solid]}>{row}</View>
      )}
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
              if (id !== active.centerId) {
                void hapticSelection();
                select(id);
              }
              close();
            }}
          />
        </Sheet>
      ) : null}
    </>
  );
}

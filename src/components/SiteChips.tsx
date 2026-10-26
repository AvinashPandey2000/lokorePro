import { ScrollView } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { makeStyles } from '@/theme';

import { Chip } from './Chip';
import { ThemedText } from './ThemedText';

export interface SiteChipsProps {
  label: string;
  sites: readonly string[];
  activeIndex: number;
  onChange: (index: number) => void;
  style?: StyleProp<ViewStyle>;
}

const useStyles = makeStyles((theme) => ({
  // flexGrow 0: a horizontal ScrollView otherwise fills a column parent's height.
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  label: { letterSpacing: 1 },
}));

/** Horizontally scrolling active-site selector under the header. */
export function SiteChips({ label, sites, activeIndex, onChange, style }: SiteChipsProps) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={[styles.row, style]}>
      <ThemedText variant="caption" weight="bold" color="textSubtle" style={styles.label}>
        {label.toUpperCase()}
      </ThemedText>
      {sites.map((site, index) => (
        <Chip key={site} label={site} active={index === activeIndex} onPress={() => onChange(index)} />
      ))}
    </ScrollView>
  );
}

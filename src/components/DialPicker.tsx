import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TABLET_SHEET_MAX } from '@/constants/layout';
import { useLocale } from '@/core/i18n/useLocale';
import { DIAL_COUNTRIES } from '@/data/countries';
import type { DialCountry } from '@/data/countries';
import { useIsTablet } from '@/hooks/useIsTablet';
import { iconSize, makeStyles, textScaling, useTheme } from '@/theme';

import { Flag } from './Flag';
import { Icon } from './Icon';
import { ThemedText } from './ThemedText';

export interface DialPickerProps {
  /** ISO country code of the selection, e.g. `'BF'`. */
  value: string;
  onChange: (code: string) => void;
}

export const filterDialCountries = (query: string, countries: readonly DialCountry[] = DIAL_COUNTRIES): readonly DialCountry[] => {
  const q = query.trim().toLowerCase();
  if (!q) return countries;
  return countries.filter(
    (country) => country.name.toLowerCase().includes(q) || country.dial.includes(q) || country.code.toLowerCase().includes(q),
  );
};

const useStyles = makeStyles((theme) => ({
  trigger: {
    minHeight: theme.control.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
  },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.colors.overlay },
  dock: { flex: 1, justifyContent: 'flex-end' },
  dockTablet: { justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl },
  sheet: {
    width: '100%',
    maxHeight: '72%',
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  sheetTablet: { maxWidth: TABLET_SHEET_MAX, borderRadius: theme.radius.xl },
  grabber: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: theme.control.iconButton,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.sm,
  },
  searchInput: { ...theme.typography.body, flex: 1, color: theme.colors.text, paddingVertical: 0 },
  list: { marginTop: theme.spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    minHeight: theme.control.inputHeight,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  rowActive: { backgroundColor: theme.colors.infoSurface },
  rowName: { flex: 1 },
  empty: { paddingVertical: theme.spacing.xl },
}));

/** Country dial-code selector: a trigger plus a searchable bottom sheet. */
export function DialPicker({ value, onChange }: DialPickerProps) {
  const theme = useTheme();
  const styles = useStyles();
  const isTablet = useIsTablet();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = DIAL_COUNTRIES.find((country) => country.code === value) ?? DIAL_COUNTRIES[0];
  const results = useMemo(() => filterDialCountries(query), [query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('auth.countryCode', { dial: selected?.dial ?? '' })}
        style={styles.trigger}
      >
        <Flag emoji={selected?.flag ?? ''} size={iconSize.lg} />
        <ThemedText weight="medium" color="textBody">
          {selected?.dial}
        </ThemedText>
        <Icon name="chevronDown" size={16} color="textSubtle" />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
        <Pressable style={styles.backdrop} onPress={close} accessibilityRole="button" accessibilityLabel={t('common.close')} />
        <SafeAreaView pointerEvents="box-none" style={[styles.dock, isTablet && styles.dockTablet]}>
          <View style={[styles.sheet, isTablet && styles.sheetTablet]} accessibilityViewIsModal>
            <View style={styles.grabber} />
            <View style={styles.search}>
              <Icon name="search" size={18} color="textSubtle" />
              <TextInput
                {...textScaling}
                value={query}
                onChangeText={setQuery}
                placeholder={t('auth.searchCountry')}
                placeholderTextColor={theme.colors.textSubtle}
                accessibilityLabel={t('auth.searchCountry')}
                style={styles.searchInput}
                autoCorrect={false}
                autoCapitalize="none"
              />
            </View>
            <FlatList
              data={results}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              ListEmptyComponent={
                <ThemedText color="textMuted" align="center" style={styles.empty}>
                  {t('auth.noCountry')}
                </ThemedText>
              }
              renderItem={({ item }) => {
                const active = item.code === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.code);
                      close();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${item.name} ${item.dial}`}
                    style={[styles.row, active && styles.rowActive]}
                  >
                    <Flag emoji={item.flag} size={iconSize.lg} />
                    <ThemedText style={styles.rowName}>{item.name}</ThemedText>
                    <ThemedText weight="medium" color="textMuted">
                      {item.dial}
                    </ThemedText>
                    {active ? <Icon name="check" size={18} color="primary" /> : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

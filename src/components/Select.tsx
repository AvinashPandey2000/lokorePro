import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles } from '@/theme';
import { hapticSelection } from '@/utils/haptics';

import { Button } from './Button';
import { Icon } from './Icon';
import type { PickerFieldProps } from './PickerField';
import { PickerField } from './PickerField';
import { Sheet } from './Sheet';
import { TextField } from './TextField';
import { ThemedText } from './ThemedText';

// Single and multi selection from a searchable sheet — replaces the legacy
// AppDropDown / AppMultiSelectDropDown (react-native-element-dropdown).

export interface SelectOption<V extends string = string> {
  label: string;
  value: V;
  /** Optional two-line presentation inside the sheet. */
  title?: string;
  detail?: string;
  leading?: ReactNode;
}

export const filterOptions = <V extends string>(options: readonly SelectOption<V>[], query: string): readonly SelectOption<V>[] => {
  const q = query.trim().toLowerCase();
  return q ? options.filter((option) => option.label.toLowerCase().includes(q)) : options;
};

const useStyles = makeStyles((theme) => ({
  options: { flexShrink: 1, gap: theme.spacing.sm },
  empty: { paddingVertical: theme.spacing.lg },
  row: {
    paddingVertical: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.control.inputHeight,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  rowLabel: { flex: 1 },
  details: { flex: 1, gap: theme.spacing.xs },
  detailRow: { paddingVertical: theme.spacing.md },
  list: { maxHeight: 360 },
  filterList: { flexShrink: 1 },
  filterRow: { paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.md, borderBottomWidth: 0 },
  selected: { backgroundColor: theme.colors.primarySoft },
}));

interface OptionListProps<V extends string> {
  options: readonly SelectOption<V>[];
  inline?: boolean;
  onEndReached?: () => void;
  listFooter?: ReactNode;
  isSelected: (value: V) => boolean;
  onToggle: (value: V) => void;
  searchable: boolean;
  filter?: boolean;
}

export function OptionList<V extends string>({ options, isSelected, onToggle, searchable, filter, onEndReached, listFooter, inline }: OptionListProps<V>) {
  const styles = useStyles();
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const visible = useMemo(() => filterOptions(options, query), [options, query]);
  const renderOption = (item: SelectOption<V>) => {
    const selected = isSelected(item.value);
    return (
      <Pressable
        key={item.value}
        onPress={() => onToggle(item.value)}
        accessibilityRole="button"
        accessibilityLabel={item.detail ? [item.title ?? item.label, item.detail].join(', ') : item.label}
        accessibilityState={{ selected }}
        style={[styles.row, filter && styles.filterRow, !!item.detail && styles.detailRow, filter && selected && styles.selected]}
      >
        {item.leading}
        {item.detail ? (
          <View style={styles.details}>
            <ThemedText weight="semibold" color={selected ? 'primaryStrong' : 'text'}>
              {item.title ?? item.label}
            </ThemedText>
            <ThemedText variant="label" color="textMuted">{item.detail}</ThemedText>
          </View>
        ) : (
          <ThemedText
            style={styles.rowLabel}
            weight={filter && selected ? 'semibold' : 'regular'}
            color={filter && selected ? 'primaryStrong' : 'text'}
          >
            {item.label}
          </ThemedText>
        )}
        {inline ? (
          <Icon name={selected ? 'radioOn' : 'circle'} color={selected ? 'primary' : 'textMuted'} />
        ) : selected ? (
          <Icon name="check" size={18} color="primary" />
        ) : null}
      </Pressable>
    );
  };
  // Short lists can live directly inside the screen's scroll view.
  if (inline) return <View style={styles.options}>{options.map(renderOption)}</View>;
  return (
    <View style={styles.options}>
      {searchable ? (
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder={t('common.search')}
          leftIcon="search"
          accessibilityLabel={t('common.search')}
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          autoCapitalize="none"
        />
      ) : null}
      <FlatList
        data={visible}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        ListFooterComponent={listFooter ? <>{listFooter}</> : null}
        ListEmptyComponent={listFooter ? null : <ThemedText color="textMuted" align="center" style={styles.empty}>{t('common.noResults')}</ThemedText>}
        keyExtractor={(item) => item.value}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={filter ? styles.filterList : styles.list}
        renderItem={({ item }) => renderOption(item)}
      />
    </View>
  );
}

export interface SelectProps<V extends string> {
  label: string;
  filter?: PickerFieldProps['filter'];
  highlightSelection?: boolean;
  inline?: boolean;
  disabled?: boolean;
  placeholder: string;
  options: readonly SelectOption<V>[];
  value: V | null;
  leading?: ReactNode;
  onChange: (value: V) => void;
  searchable?: boolean;
  error?: string | null;
}

export function Select<V extends string>({ label, filter, highlightSelection, inline, disabled, placeholder, leading, options, value, onChange, searchable = true, error }: SelectProps<V>) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const choose = (next: V) => {
    if (next !== value) void hapticSelection();
    onChange(next);
  };
  if (inline && !disabled && !searchable && !error) {
    return (
      <OptionList
        inline
        filter
        options={options}
        searchable={false}
        isSelected={candidate => candidate === value}
        onToggle={choose}
      />
    );
  }
  const selected = options.find((option) => option.value === value);
  return (
    <>
      <PickerField
        label={label}
        filter={filter}
        disabled={disabled}
        display={selected?.label ?? ''}
        placeholder={placeholder}
        leading={selected?.leading ?? leading}
        icon="chevronDown"
        onOpen={() => setOpen(true)}
        error={error}
        expanded={open}
      />
      <Sheet listBody visible={open} onClose={() => setOpen(false)} title={label} closeLabel={t('common.close')}>
        <OptionList
          options={options}
          filter={!!filter || highlightSelection}
          searchable={searchable}
          isSelected={(candidate) => candidate === value}
          onToggle={(next) => {
            choose(next);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

export interface MultiSelectProps<V extends string> {
  label: string;
  placeholder: string;
  options: readonly SelectOption<V>[];
  value: readonly V[];
  onChange: (values: V[]) => void;
  searchable?: boolean;
  error?: string | null;
}

export const toggleValue = <V extends string>(values: readonly V[], value: V): V[] =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

export function MultiSelect<V extends string>({ label, placeholder, options, value, onChange, searchable = true, error }: MultiSelectProps<V>) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<readonly V[]>(value);
  const display = options
    .filter((option) => value.includes(option.value))
    .map((option) => option.label)
    .join(', ');
  return (
    <>
      <PickerField
        label={label}
        display={display}
        placeholder={placeholder}
        icon="chevronDown"
        onOpen={() => {
          setDraft(value);
          setOpen(true);
        }}
        error={error}
        expanded={open}
      />
      <Sheet listBody visible={open} onClose={() => setOpen(false)} title={label} closeLabel={t('common.close')}>
        <OptionList
          options={options}
          searchable={searchable}
          isSelected={(candidate) => draft.includes(candidate)}
          onToggle={(next) => setDraft((current) => toggleValue(current, next))}
        />
        <Button
          title={t('common.done')}
          onPress={() => {
            onChange([...draft]);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

import { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';

import { useLocale } from '@/core/i18n/useLocale';
import { makeStyles, useTheme } from '@/theme';

import { Button } from './Button';
import { Icon } from './Icon';
import { PickerField } from './PickerField';
import { Sheet } from './Sheet';
import { ThemedText } from './ThemedText';

// Single and multi selection from a searchable sheet — replaces the legacy
// AppDropDown / AppMultiSelectDropDown (react-native-element-dropdown).

export interface SelectOption<V extends string = string> {
  label: string;
  value: V;
}

export const filterOptions = <V extends string>(options: readonly SelectOption<V>[], query: string): readonly SelectOption<V>[] => {
  const q = query.trim().toLowerCase();
  return q ? options.filter((option) => option.label.toLowerCase().includes(q)) : options;
};

const useStyles = makeStyles((theme) => ({
  search: {
    ...theme.typography.body,
    minHeight: theme.control.iconButton,
    borderWidth: theme.control.borderWidth,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: theme.control.inputHeight,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  rowLabel: { flex: 1 },
  list: { maxHeight: 360 },
}));

interface OptionListProps<V extends string> {
  options: readonly SelectOption<V>[];
  isSelected: (value: V) => boolean;
  onToggle: (value: V) => void;
  searchable: boolean;
}

function OptionList<V extends string>({ options, isSelected, onToggle, searchable }: OptionListProps<V>) {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const visible = useMemo(() => filterOptions(options, query), [options, query]);
  return (
    <View>
      {searchable ? (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('common.search')}
          placeholderTextColor={theme.colors.textSubtle}
          accessibilityLabel={t('common.search')}
          autoCorrect={false}
          style={styles.search}
        />
      ) : null}
      <FlatList
        data={visible}
        keyExtractor={(item) => item.value}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        renderItem={({ item }) => {
          const selected = isSelected(item.value);
          return (
            <Pressable
              onPress={() => onToggle(item.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={styles.row}
            >
              <ThemedText style={styles.rowLabel}>{item.label}</ThemedText>
              {selected ? <Icon name="check" size={18} color="primary" /> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export interface SelectProps<V extends string> {
  label: string;
  placeholder: string;
  options: readonly SelectOption<V>[];
  value: V | null;
  onChange: (value: V) => void;
  searchable?: boolean;
  error?: string | null;
}

export function Select<V extends string>({ label, placeholder, options, value, onChange, searchable = true, error }: SelectProps<V>) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  return (
    <>
      <PickerField label={label} display={selected?.label ?? ''} placeholder={placeholder} icon="chevronDown" onOpen={() => setOpen(true)} error={error} expanded={open} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} closeLabel={t('common.close')}>
        <OptionList
          options={options}
          searchable={searchable}
          isSelected={(candidate) => candidate === value}
          onToggle={(next) => {
            onChange(next);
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
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} closeLabel={t('common.close')}>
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

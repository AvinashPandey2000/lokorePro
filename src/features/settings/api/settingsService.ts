import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { LocalePair } from '@/core/i18n';

export interface PreferenceSetting {
  key: string;
  label: LocalePair;
  desc: LocalePair;
  on: boolean;
}

export interface DelegationSetting {
  key: string;
  center: string;
  scope: LocalePair;
  on: boolean;
}

export interface ProviderSettings {
  prefs: PreferenceSetting[];
  delegations: DelegationSetting[];
}

export type SettingKind = 'prefs' | 'delegations';

export const settingsKeys = {
  all: ['settings'] as const,
  detail: () => [...settingsKeys.all, 'detail'] as const,
};

export const getSettings = (): Promise<ProviderSettings> => mockRequest(() => mockBackend.settings());

export const updateSetting = ({ kind, key, on }: { kind: SettingKind; key: string; on: boolean }): Promise<void> =>
  mockRequest(() => (kind === 'prefs' ? mockBackend.setPreference(key, on) : mockBackend.setDelegation(key, on)));

/** Pure: flips one toggle in a settings snapshot. */
export const applySetting = (settings: ProviderSettings, kind: SettingKind, key: string, on: boolean): ProviderSettings => ({
  ...settings,
  [kind]: settings[kind].map((row) => (row.key === key ? { ...row, on } : row)),
});

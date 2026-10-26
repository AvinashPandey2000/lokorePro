import { mockRequest } from '@/core/api/mockTransport';
import { mockBackend } from '@/data/mock/backend';
import type { LocalePair } from '@/core/i18n';
import type { MockProfileField, ProviderIdentity } from '@/data/mock/loktore';

export interface ProviderProfile {
  details: MockProfileField[];
  contact: MockProfileField[];
  checklist: { label: LocalePair; done: boolean }[];
  strength: number;
}

export const providerKeys = {
  all: ['provider'] as const,
  identity: () => [...providerKeys.all, 'identity'] as const,
  profile: () => [...providerKeys.all, 'profile'] as const,
};

export const getProviderIdentity = (): Promise<ProviderIdentity> => mockRequest(() => mockBackend.identity());

export const getProviderProfile = (): Promise<ProviderProfile> => mockRequest(() => mockBackend.profile());

export const updateProviderProfile = (values: Record<string, string>): Promise<void> =>
  mockRequest(() => mockBackend.updateProfile(values));

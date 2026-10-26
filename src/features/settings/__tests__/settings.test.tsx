import { act, renderHook, waitFor } from '@testing-library/react-native';

import { resetMockBackend } from '@/data/mock/backend';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { applySetting, getSettings } from '../api/settingsService';
import { useSettings, useUpdateSetting } from '../hooks';

describe('settings', () => {
  beforeEach(() => resetMockBackend());

  it('flips one toggle immutably', async () => {
    const settings = await getSettings();
    const next = applySetting(settings, 'prefs', 'weekly', true);
    expect(next.prefs.find((p) => p.key === 'weekly')?.on).toBe(true);
    expect(settings.prefs.find((p) => p.key === 'weekly')?.on).toBe(false);
  });

  it('persists a toggle so a refetch sees it', async () => {
    const wrapper = makeWrapper(createTestContext());
    const hook = await renderHook(() => ({ query: useSettings(), update: useUpdateSetting() }), { wrapper });
    await waitFor(() => expect(hook.result.current.query.data).toBeDefined());
    await act(async () => {
      await hook.result.current.update.mutateAsync({ kind: 'delegations', key: 'lumiere', on: true });
    });
    await waitFor(() => expect(hook.result.current.query.data?.delegations.find((d) => d.key === 'lumiere')?.on).toBe(true));
    expect((await getSettings()).delegations.find((d) => d.key === 'lumiere')?.on).toBe(true);
  });
});

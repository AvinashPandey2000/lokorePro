import { act, renderHook, waitFor } from '@testing-library/react-native';

import { resetMockBackend } from '@/data/mock/backend';
import { createTestContext, makeWrapper } from '@/test-utils/providers';

import { useAppointment, useAppointments, useUpdateAppointmentStatus } from '../hooks';

describe('appointment hooks', () => {
  beforeEach(() => resetMockBackend());

  it('loads the list and a single appointment', async () => {
    const wrapper = makeWrapper(createTestContext());
    const list = await renderHook(() => useAppointments(), { wrapper });
    await waitFor(() => expect(list.result.current.data).toHaveLength(8));
    const detail = await renderHook(() => useAppointment('a3'), { wrapper });
    await waitFor(() => expect(detail.result.current.data?.name).toBe('Fatou Diallo'));
  });

  it('does not request a detail without an id', async () => {
    const wrapper = makeWrapper(createTestContext());
    const detail = await renderHook(() => useAppointment(undefined), { wrapper });
    expect(detail.result.current.fetchStatus).toBe('idle');
  });

  it('surfaces not-found as an error state', async () => {
    const wrapper = makeWrapper(createTestContext());
    const detail = await renderHook(() => useAppointment('missing'), { wrapper });
    await waitFor(() => expect(detail.result.current.isError).toBe(true));
    expect(detail.result.current.error).toMatchObject({ kind: 'notFound' });
  });

  it('updates the list and detail caches after a status change', async () => {
    const context = createTestContext();
    const wrapper = makeWrapper(context);
    const hook = await renderHook(() => ({ list: useAppointments(), update: useUpdateAppointmentStatus() }), { wrapper });
    await waitFor(() => expect(hook.result.current.list.data).toBeDefined());
    await act(async () => {
      await hook.result.current.update.mutateAsync({ id: 'a3', status: 'confirmed' });
    });
    await waitFor(() => expect(hook.result.current.list.data?.find((appt) => appt.id === 'a3')?.st).toBe('confirmed'));
    expect(context.queryClient.getQueryData(['appointments', 'detail', 'a3'])).toMatchObject({ st: 'confirmed' });
  });
});

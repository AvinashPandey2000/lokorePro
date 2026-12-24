import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

import { hasIdleWindowElapsed, useIdleLogout } from '../useIdleLogout';

const MINUTE = 60_000;

describe('hasIdleWindowElapsed', () => {
  // Timers are suspended in the background, so the decision on return is made
  // from wall-clock timestamps.
  it('signs out after the idle window was spent in the background', () => {
    expect(hasIdleWindowElapsed(0, 2 * MINUTE, MINUTE)).toBe(true);
    expect(hasIdleWindowElapsed(0, MINUTE, MINUTE)).toBe(true);
  });

  it('keeps the session after a short trip to the background', () => {
    expect(hasIdleWindowElapsed(0, 10_000, MINUTE)).toBe(false);
  });

  it('ignores a return without a recorded background time, or a disabled timeout', () => {
    expect(hasIdleWindowElapsed(null, 10 * MINUTE, MINUTE)).toBe(false);
    expect(hasIdleWindowElapsed(0, 10 * MINUTE, 0)).toBe(false);
  });
});

describe('useIdleLogout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('fires after the idle window, and activity resets it', async () => {
    const onTimeout = jest.fn();
    const hook = await renderHook(() => useIdleLogout({ onTimeout, timeoutMinutes: 1 }));
    await act(async () => {
      jest.advanceTimersByTime(50_000);
    });
    await act(async () => {
      hook.result.current.registerActivity();
    });
    await act(async () => {
      jest.advanceTimersByTime(50_000);
    });
    expect(onTimeout).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(20_000);
    });
    expect(onTimeout).toHaveBeenCalledTimes(1);
    await hook.unmount();
  });

  it('counts inactivity before and during backgrounding against the same deadline', async () => {
    const onTimeout = jest.fn();
    const spy = jest.spyOn(AppState, 'addEventListener');
    const hook = await renderHook(() => useIdleLogout({ onTimeout, timeoutMinutes: 1 }));
    const change = spy.mock.calls.find(([event]) => event === 'change')?.[1];
    if (!change) throw new Error('Missing lifecycle listener');
    await act(async () => {
      jest.advanceTimersByTime(40_000);
      change('background');
      jest.advanceTimersByTime(15_000);
      change('active');
      jest.advanceTimersByTime(5_000);
    });
    expect(onTimeout).toHaveBeenCalledTimes(1);
    await hook.unmount();
    spy.mockRestore();
  });

  it('does nothing while disabled or set to 0 minutes', async () => {
    const onTimeout = jest.fn();
    await renderHook(() => useIdleLogout({ onTimeout, timeoutMinutes: 1, enabled: false }));
    await renderHook(() => useIdleLogout({ onTimeout, timeoutMinutes: 0 }));
    await act(async () => {
      jest.advanceTimersByTime(10 * MINUTE);
    });
    expect(onTimeout).not.toHaveBeenCalled();
  });
});

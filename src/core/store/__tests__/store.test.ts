import { createAppStore, PERSIST_VERSION } from '../store';
import { signedIn } from '../sessionSlice';

describe('store', () => {
  it('exposes the three client-state slices and nothing server-owned', () => {
    const store = createAppStore();
    const slices = Object.keys(store.getState()).filter((key) => key !== '_persist');
    expect(slices.sort()).toEqual(['availability', 'preferences', 'session']);
  });

  it('keeps session state serializable (no token in Redux)', () => {
    const store = createAppStore();
    store.dispatch(signedIn({ userId: 'u1' }));
    expect(JSON.stringify(store.getState().session)).not.toMatch(/token/i);
  });

  it('versions the persisted shape', () => {
    expect(PERSIST_VERSION).toBeGreaterThanOrEqual(1);
  });
});

import { availabilityChanged, availabilitySlice, availabilityToggled } from '../availabilitySlice';
import { introCompleted, languageChanged, preferencesSlice } from '../preferencesSlice';
import { sessionRestored, sessionSlice, signedIn, signedOut, signOutReasonAcknowledged } from '../sessionSlice';

describe('sessionSlice', () => {
  const reduce = sessionSlice.reducer;
  const initial = reduce(undefined, { type: '@@init' });

  it('starts restoring so the splash can wait for the session', () => {
    expect(initial.status).toBe('restoring');
  });

  it('restores to signed in or signed out', () => {
    expect(reduce(initial, sessionRestored({ userId: 'u1' }))).toMatchObject({ status: 'signedIn', userId: 'u1' });
    expect(reduce(initial, sessionRestored(null))).toMatchObject({ status: 'signedOut', userId: null });
  });

  it('records why the user was signed out, and clears it on sign in', () => {
    const out = reduce(reduce(initial, signedIn({ userId: 'u1' })), signedOut('idle'));
    expect(out).toMatchObject({ status: 'signedOut', userId: null, lastSignOutReason: 'idle' });
    expect(reduce(out, signOutReasonAcknowledged()).lastSignOutReason).toBeNull();
    expect(reduce(out, signedIn({ userId: 'u2' })).lastSignOutReason).toBeNull();
  });
});

describe('preferencesSlice', () => {
  it('stores the language and intro completion', () => {
    const reduce = preferencesSlice.reducer;
    let state = reduce(undefined, { type: '@@init' });
    expect(state).toEqual({ language: null, hasSeenIntro: false });
    state = reduce(reduce(state, languageChanged('en')), introCompleted());
    expect(state).toEqual({ language: 'en', hasSeenIntro: true });
  });
});

describe('availabilitySlice', () => {
  it('defaults to available and toggles', () => {
    const reduce = availabilitySlice.reducer;
    const initial = reduce(undefined, { type: '@@init' });
    expect(initial.available).toBe(true);
    expect(reduce(initial, availabilityToggled()).available).toBe(false);
    expect(reduce(initial, availabilityChanged(false)).available).toBe(false);
  });
});

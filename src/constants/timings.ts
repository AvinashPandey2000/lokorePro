// Named timing constants. A bare `setTimeout(fn, 450)` hides *why* the delay
// exists; each constant names a deliberate delay. Prefer a real event (an
// animation callback, a sheet's `onClose`) over a timer where possible.

export const TIMING = {
  /** Focus a freshly mounted input once layout has settled. */
  FOCUS_SETTLE_MS: 50,
  /** Run a callback just after a native picker/sheet finishes dismissing. */
  PICKER_DISMISS_MS: 100,
  /** Debounce search-as-you-type before filtering or hitting the API. */
  SEARCH_DEBOUNCE_MS: 350,
  /** Base delay for query retry backoff. */
  RETRY_BASE_MS: 500,
  /** Upper bound for query retry backoff. */
  RETRY_MAX_MS: 10_000,
  /** How long a toast stays visible (DESIGN_RULES §7: about 3 seconds). */
  TOAST_MS: 3000,
  /** Mock services resolve after this so pending states are exercised. */
  MOCK_LATENCY_MS: 250,
} as const;

import { useEffect, useState } from 'react';

import { TIMING } from '@/constants/timings';

/** Returns `value` once it has stopped changing for `delayMs`. */
export const useDebouncedValue = <T,>(value: T, delayMs: number = TIMING.SEARCH_DEBOUNCE_MS): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};

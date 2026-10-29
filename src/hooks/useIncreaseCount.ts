import { useState } from 'react';

/**
 * Counts how many times `value` has gone up since mount. Feed it to an
 * animation trigger so a badge reacts to new items but not to items being
 * cleared. Uses the "previous value in state" pattern (no effect, no ref
 * read during render).
 */
export const useIncreaseCount = (value: number): number => {
  const [previous, setPrevious] = useState(value);
  const [count, setCount] = useState(0);
  if (value !== previous) {
    setPrevious(value);
    if (value > previous) setCount((current) => current + 1);
  }
  return count;
};

import { useEffect, useState } from 'react';

/** The value once it has stopped changing for `delay` ms, so a search doesn't call the API on every key. */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

import { useCallback, useState } from 'react';

function readStored(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * useState that survives a reload (localStorage, JSON). Storage that is
 * blocked or full only means the value is not remembered; it never throws.
 * Use for per-viewer conveniences: table density, page size, split widths.
 * @template T
 * @param {string} key  storage key, e.g. `dpdp.table.rca.incidents.u-1`
 * @param {T} fallback
 * @returns {[T, (next: T | ((current: T) => T)) => void]}
 */
export function usePersistentState(key, fallback) {
  const [value, setValue] = useState(() => readStored(key, fallback));

  const setAndStore = useCallback((next) => {
    setValue((current) => {
      const resolved = typeof next === 'function' ? next(current) : next;
      try { window.localStorage.setItem(key, JSON.stringify(resolved)); } catch { /* not remembered */ }
      return resolved;
    });
  }, [key]);

  return [value, setAndStore];
}

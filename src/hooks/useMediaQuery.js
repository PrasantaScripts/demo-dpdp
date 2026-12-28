import { useCallback, useSyncExternalStore } from 'react';

// Narrow-screen breakpoints (docs/DESIGN.md §6). Below 1024px the sidebar is
// the icon rail; below 768px (a phone) it is an off-canvas sheet, and the
// Settings and Help sub-navigation folds behind a button.
export const ICON_RAIL_QUERY = '(max-width: 1023px)';
export const PHONE_QUERY = '(max-width: 767px)';

function canMatchMedia() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

/**
 * True while the CSS media query matches, updated when it starts or stops
 * matching (window resize, OS setting change). Returns false where there is
 * no `matchMedia` (server render, bare jsdom).
 *
 *   const isWide = useMediaQuery('(min-width: 1280px)');
 *
 * @param {string} query  a CSS media query
 * @returns {boolean}
 */
export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    if (!canMatchMedia()) return () => {};
    const mediaQueryList = window.matchMedia(query);
    // Safari before 14 only has the older addListener / removeListener pair.
    if (typeof mediaQueryList.addEventListener === 'function') {
      mediaQueryList.addEventListener('change', onChange);
      return () => mediaQueryList.removeEventListener('change', onChange);
    }
    mediaQueryList.addListener(onChange);
    return () => mediaQueryList.removeListener(onChange);
  }, [query]);

  const getSnapshot = () => (canMatchMedia() ? window.matchMedia(query).matches : false);
  const getServerSnapshot = () => false;

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

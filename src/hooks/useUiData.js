import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { getPage } from '../api/ui.api.js';

// Each page's last answer, per signed-in person and application (2026-11-13).
// Going back to a page shows it at once from here while a fresh copy loads
// behind it, instead of a spinner every time. Keyed by the user, so another
// person signing in on the same browser never sees it.
const remembered = new Map();

// The request still on its way for each key (2026-12-08). A page that mounts
// again, or a second copy of it, while the first request is out waits for
// that one instead of asking the server again.
const inFlight = new Map();

function fetchPage(key, page) {
  let request = inFlight.get(key);
  if (!request) {
    request = getPage(page).finally(() => { inFlight.delete(key); });
    inFlight.set(key, request);
  }
  return request;
}

// Fetch one /ui/<page> payload. Refetches when the selected application
// changes. `data === null` after load means the server answered but no
// analysis run exists yet (meta.reason 'no_run').
export function useUiData(page) {
  const appId = useSelector((s) => s.session?.currentAppId);
  const userId = useSelector((s) => s.auth?.user?.id);
  const key = `${userId || ''}|${appId || ''}|${page}`;
  const [state, setState] = useState(() => (remembered.has(key)
    ? { data: remembered.get(key), loading: false, error: '' }
    : { data: undefined, loading: true, error: '' }));

  // The key the page shows now. An answer that comes back after the person
  // switched application (or user) belongs to the old key: it is remembered
  // for that key but never shown here.
  const shownKey = useRef(key);
  shownKey.current = key;

  const load = useCallback(async () => {
    const shown = remembered.has(key);
    // With a remembered copy on screen, refresh quietly: no spinner.
    if (shown) setState({ data: remembered.get(key), loading: false, error: '' });
    else setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await fetchPage(key, page);
      remembered.set(key, data);
      if (shownKey.current !== key) return;
      setState({ data, loading: false, error: '' });
    } catch (err) {
      if (shownKey.current !== key) return;
      const msg = err?.response?.data?.error?.message || err.message || 'Failed to load';
      // Keep showing the remembered copy if the refresh fails.
      if (!shown) setState({ data: undefined, loading: false, error: msg });
    }
  }, [page, key]);

  useEffect(() => { load(); }, [load]);

  return { ...state, retry: load };
}

/**
 * The /ui/<page> payload this session already loaded for the signed-in person
 * and the selected application, or undefined. It never fetches: use it where
 * a page shows something extra only when the data is already at hand (the
 * Help centre's getting-started checklist).
 */
export function useRememberedUiData(page) {
  const appId = useSelector((s) => s.session?.currentAppId);
  const userId = useSelector((s) => s.auth?.user?.id);
  return getRememberedUiData(userId, appId, page);
}

/**
 * The same remembered payload outside a component (the command palette reads
 * several pages at once). undefined when this session has not loaded it;
 * null when it loaded and the application has no analysis run. Never fetches.
 */
export function getRememberedUiData(userId, appId, page) {
  return remembered.get(`${userId || ''}|${appId || ''}|${page}`);
}

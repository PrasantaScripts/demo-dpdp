// The records the command palette searches (decision D-12):
// 1. pages this session already loaded (the useUiData page cache);
// 2. when the palette opens, the existing GET /ui/<page> read of each ENABLED
//    module not loaded yet, once per palette session. A 403 (or any other
//    error) contributes nothing; a locked module is never fetched;
// 3. consent screens only from the consent manager's loaded table: their own
//    endpoint is never called for search.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { getPage } from '@/api/ui.api.js';
import { getRememberedUiData } from '@/hooks/useUiData.js';
import { isModuleEnabled } from '@/config/deploymentConfig.js';
import { RECORD_PAGES, recordsFromPage, recordsFromScreens } from './searchSources.js';

// Pages the palette fetched itself, per user and application:
// key → payload (null when the server has no run), or DENIED after a 403.
const DENIED = Symbol('denied');
const fetchedPages = new Map();

// The consent manager's screen rows, per user and application.
const screenRows = new Map();

function cacheKey(userId, appId, page) {
  return `${userId || ''}|${appId || ''}|${page}`;
}

/** The consent screens list hands its rows (ScreensList's records) to search. */
export function useRememberScreensForSearch(rows) {
  const userId = useSelector((state) => state.auth?.user?.id);
  const appId = useSelector((state) => state.session?.currentAppId);
  useEffect(() => {
    screenRows.set(cacheKey(userId, appId, 'consent-screens'), rows);
  }, [userId, appId, rows]);
}

/** The payload for `page`: the page cache first, then the palette's own fetch. */
function knownPayload(userId, appId, page) {
  const remembered = getRememberedUiData(userId, appId, page);
  if (remembered !== undefined) return remembered;
  const fetched = fetchedPages.get(cacheKey(userId, appId, page));
  if (fetched === undefined || fetched === DENIED) return undefined;
  return fetched;
}

/**
 * @param {boolean} open  whether the palette is open
 * @returns {{ records: Object[], loading: boolean }}
 */
export function useRecordSearch(open) {
  const userId = useSelector((state) => state.auth?.user?.id);
  const appId = useSelector((state) => state.session?.currentAppId);
  // Bumped when a fetch lands, so the records are rebuilt.
  const [version, setVersion] = useState(0);
  const [pending, setPending] = useState(0);
  // Pages already asked for during this palette session.
  const askedRef = useRef(new Set());

  useEffect(() => {
    if (!open) {
      askedRef.current = new Set();
      return undefined;
    }
    let active = true;
    for (const source of RECORD_PAGES) {
      if (!isModuleEnabled(source.moduleId)) continue;
      const key = cacheKey(userId, appId, source.page);
      if (askedRef.current.has(key)) continue;
      if (getRememberedUiData(userId, appId, source.page) !== undefined) continue;
      if (fetchedPages.has(key)) continue;
      askedRef.current.add(key);
      setPending((count) => count + 1);
      getPage(source.page)
        .then((data) => { fetchedPages.set(key, data ?? null); })
        .catch((error) => {
          // Forbidden stays forbidden for this person; other errors are retried next time.
          if (error?.response?.status === 403) fetchedPages.set(key, DENIED);
        })
        .finally(() => {
          if (!active) return;
          setPending((count) => count - 1);
          setVersion((current) => current + 1);
        });
    }
    return () => {
      active = false;
      setPending(0);
    };
  }, [open, userId, appId]);

  const records = useMemo(() => {
    if (!open) return [];
    const all = [];
    for (const source of RECORD_PAGES) {
      if (!isModuleEnabled(source.moduleId)) continue;
      const payload = knownPayload(userId, appId, source.page);
      for (const record of recordsFromPage(source.page, payload)) all.push(record);
    }
    if (isModuleEnabled('consent')) {
      const rows = screenRows.get(cacheKey(userId, appId, 'consent-screens'));
      for (const record of recordsFromScreens(rows)) all.push(record);
    }
    return all;
    // `version` is in the list only as the signal that a fetched page arrived.
  }, [open, userId, appId, version]);

  return { records, loading: pending > 0 };
}

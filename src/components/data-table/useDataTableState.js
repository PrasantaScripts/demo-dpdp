import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { emptyTableState, hasTableState, parseTableState, tableParamKey, writeTableState } from '@/lib/tableUrlState.js';

/**
 * The table's shareable state (search, view, sort, filters, selection, page,
 * page size), kept in the URL through React Router so links restore it.
 * With `syncUrl: false` the same state lives in memory instead (tables inside
 * dialogs, or several small tables where links make no sense).
 *
 * @param {{ columns: Array, namespace?: string, syncUrl?: boolean, viewIds?: string[], defaultFilters?: Object }} options
 * @returns {{
 *   state: import('@/lib/tableUrlState.js').TableUrlState,
 *   setState: (patch: Object | ((current: Object) => Object)) => void,
 *   startedWithUrlState: boolean,
 *   selectionParamKey: string
 * }}
 */
export function useDataTableState({ columns, namespace, syncUrl = true, viewIds, defaultFilters }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewIdsKey = viewIds ? viewIds.join('|') : '';

  const urlState = useMemo(
    () => parseTableState(searchParams, columns, { namespace, viewIds }),
    // viewIds is compared by content so an inline array does not re-parse every render.
    [searchParams, columns, namespace, viewIdsKey]
  );
  const [startedWithUrlState] = useState(() => syncUrl && hasTableState(searchParams, { namespace }));
  // Filters the table opens with when its link carries no table state
  // (Settings → Retention opens on "Status: Open"). They count from the first
  // render, so the plain link stays plain, and are written to the URL with the
  // first change, after which the URL is the truth: a removed default chip
  // stays removed for the visit.
  const pendingDefaultsRef = useRef(defaultFilters && syncUrl && !startedWithUrlState ? defaultFilters : null);
  const [memoryState, setMemoryState] = useState(() => ({ ...emptyTableState(), filters: { ...defaultFilters } }));

  let state = memoryState;
  if (syncUrl) {
    const pendingDefaults = pendingDefaultsRef.current;
    state = pendingDefaults ? { ...urlState, filters: { ...pendingDefaults, ...urlState.filters } } : urlState;
  }

  // React Router's functional setSearchParams sees the params of the last
  // render, so two updates in one event would overwrite each other. Keeping
  // the latest state and params here lets updates build on each other.
  const latest = useRef({ state, params: searchParams });
  latest.current = { state, params: searchParams };

  const setState = useCallback((patch) => {
    const current = latest.current.state;
    const changes = typeof patch === 'function' ? patch(current) : patch;
    const next = { ...current, ...changes };
    if (!syncUrl) {
      latest.current = { ...latest.current, state: next };
      setMemoryState(next);
      return;
    }
    const nextParams = writeTableState(latest.current.params, next, { namespace, columns });
    latest.current = { state: next, params: nextParams };
    pendingDefaultsRef.current = null;
    // replace: typing, sorting and paging should not fill the back-button history.
    setSearchParams(nextParams, { replace: true });
  }, [syncUrl, namespace, columns, setSearchParams]);

  return { state, setState, startedWithUrlState, selectionParamKey: tableParamKey('sel', namespace) };
}

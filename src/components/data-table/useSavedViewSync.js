import { useEffect, useState } from 'react';
import { getDefaultSavedView } from '@/lib/savedViews.js';
import { parseTableState, serializeTableState } from '@/lib/tableUrlState.js';

/**
 * Connects saved views to the live table: what "save" captures, what
 * "apply" restores, and the user's default view when the table opens with
 * no state in the URL.
 */
export function useSavedViewSync({ tableId, userId, columns, viewIds, state, setState, prefs, setPrefs, startedWithUrlState }) {
  const [activeSavedViewId, setActiveSavedViewId] = useState(null);

  function getCurrentState() {
    return {
      search: state.search,
      filters: state.filters,
      sort: state.sort,
      view: state.view,
      density: prefs.density,
      columns: {
        visibility: prefs.columnVisibility,
        order: prefs.columnOrder,
        sizing: prefs.columnSizing,
        pinFirstColumn: prefs.pinFirstColumn
      }
    };
  }

  function applySavedView(view) {
    const saved = view.state || {};
    // A view saved before a column was renamed or removed: round-tripping
    // through the URL format drops whatever no longer fits.
    const safe = parseTableState(serializeTableState(saved, { columns }), columns, { viewIds });
    setState({ search: safe.search, filters: safe.filters, sort: safe.sort, view: safe.view, page: 1 });

    const prefChanges = {};
    if (saved.density) prefChanges.density = saved.density;
    if (saved.columns) {
      prefChanges.columnVisibility = saved.columns.visibility || {};
      prefChanges.columnOrder = saved.columns.order || [];
      prefChanges.columnSizing = saved.columns.sizing || {};
      prefChanges.pinFirstColumn = saved.columns.pinFirstColumn !== false;
    }
    setPrefs(prefChanges);
  }

  // Once, on open: a link always wins over the default view.
  useEffect(() => {
    if (startedWithUrlState) return;
    const defaultView = getDefaultSavedView(tableId, userId);
    if (!defaultView) return;
    applySavedView(defaultView);
    setActiveSavedViewId(defaultView.id);
  }, []);

  return { activeSavedViewId, setActiveSavedViewId, getCurrentState, applySavedView };
}

// The DataTable kit (docs/ARCHITECTURE.md §7). Screens import from here.
//
//   import { DataTable, Highlight } from '@/components/data-table';
//
//   const columns = [
//     { accessorKey: 'id', header: 'ID', size: 150, meta: { mono: true, hideable: false } },
//     { accessorKey: 'title', header: 'Title', size: 320 },
//     { accessorKey: 'severity', header: 'Severity', size: 120,
//       meta: { filter: { type: 'multi', options: [{ value: 'high', label: 'High' }, …] } },
//       cell: ({ getValue }) => <SeverityBadge value={getValue()} /> },
//     { accessorKey: 'records', header: 'Records', meta: { align: 'right', filter: { type: 'range' } } },
//     { accessorKey: 'detected', header: 'Detected', meta: { filter: { type: 'date' } } },
//   ];
//
//   <DataTable
//     id="rca.incidents"
//     columns={columns}            // keep the array stable (module scope or useMemo)
//     data={incidents}
//     views={[{ id: 'open', label: 'Open', filter: (row) => row.status === 'open', default: true }, { id: 'all', label: 'All' }]}
//     searchFields={['id', 'title', 'application']}
//     rowActions={(row) => [{ label: 'Assign', icon: UserPlus, onSelect: () => assign(row) }]}
//     bulkActions={[{ label: 'Mark resolved', onSelect: (rows) => resolve(rows) }]}
//     selectedId={selectedId}
//     onSelect={(row) => setSelectedId(row.id)}
//   />
//
// Props
//   id                 string, required. Key for preferences, saved views and (optionally) URL params.
//   columns            TanStack ColumnDef[]. meta: { label, filter: { type: 'multi'|'single'|'range'|'date'|'boolean',
//                      options?, icon?, prefix? (range), trueLabel?/falseLabel? (boolean) }, align: 'left'|'right',
//                      mono, wrap, pinned, hideable (default true), sortable (default true), searchable (default true),
//                      defaultHidden, filterValue(row) (value used for filtering and searching instead of the accessor) }.
//   data               records. getRowId(record) defaults to record.id.
//   mode               'client' (default) or 'server-filters': search and filters are not applied locally; the
//                      table calls onQueryChange({ search, filters, sort }) on open and on every change.
//   meta.filter.server a filter the server applies (one request parameter): it is a normal chip, but the rows
//                      are not filtered again here and its options show no counts. The table calls
//                      onServerFiltersChange({ columnId: value }) with the active server filters on open and on
//                      every change; the screen sends them with its request (Settings → Audit log, review R-15).
//                      Offer only what the server takes: a 'single' filter for a one-value parameter.
//   defaultFilters     { columnId: value } the table opens with when its link carries no table state
//                      (Retention opens on "Status: Open"). Written to the URL once; removing the chip sticks.
//   views              segmented views [{ id, label, filter?(record), default?, searchLabel? }] with live counts.
//                      A view without `filter` is the "all" view: the no-results state offers it as
//                      "Search all statuses" (or its searchLabel).
//   searchFields       column ids or record paths the search box matches (default: every accessor column).
//   rowActions(record) [{ label, icon?, onSelect(), destructive?, disabled? }]. Copy ID and Copy link are always added.
//   bulkActions        [{ label, icon?, onSelect(records, { clearSelection }), destructive?, disabled?, disabledReason? }]
//                      (disabled / disabledReason may be functions of the ticked records). Adds the checkbox
//                      column when non-empty; pass none to a user who may not run them. useBulkAction() builds
//                      them with the confirm dialog, result toast, refetch and cleared selection.
//   selectedId         controlled selection (ListDetailLayout). Omit to let the table keep it.
//   onSelect(record)   click, ↑ / ↓ (unless selectionFollowsFocus={false}) and a deep link's ?sel= call it.
//   onOpen(record)     Enter (and nothing else). Without it Enter selects.
//   groupBy            column id, record path or (record) => key; renderGroupHeader(group) for the group label.
//                      Rows with no value form the last group, labelled emptyGroupLabel (default "None").
//   viewOptions        nodes for the table's "View" popover (e.g. Group by); with them, saved views, columns
//                      and density sit in that popover too.
//   loading, error, onRetry, emptyState ({ title, description, action: { label, onSelect } } or a node).
//   scopeNote          "Searching this page only" style note under the toolbar.
//   toolbarExtra       nodes after Add filter (e.g. a Group by select). primaryAction: the one primary button.
//   compactSettings    for short settings lists: with 10 rows or fewer, saved views, columns and
//                      density sit behind one "View" button instead of three (review R-17).
//   urlNamespace       true (use id) or a string, when two tables share a page. syncUrl={false} keeps state in memory.
//   searchPlaceholder, searchShortcut (default true: "/" focuses the search), virtualizeAbove (default 200),
//   ariaLabel, className. now: a fixed Date for the date presets (tests).

export { DataTable } from './DataTable.jsx';
export { Highlight, useTableSearch } from './highlight.jsx';
export { DataTableSearch } from './DataTableSearch.jsx';
export { FilterBuilder } from './FilterBuilder.jsx';
// FilterEditor / FilterEditorPanel are not re-exported: FilterBuilder loads them
// lazily, and a static re-export here would pull them (and the calendar) back
// into every table screen's first download. Import FilterEditorPanel.jsx directly.
export { FilterChips } from './FilterChips.jsx';
export { SegmentedViews } from './SegmentedViews.jsx';
export { SavedViewsMenu } from './SavedViewsMenu.jsx';
export { ColumnsMenu } from './ColumnsMenu.jsx';
export { DensityToggle } from './DensityToggle.jsx';
export { DataTablePagination } from './DataTablePagination.jsx';
export { BulkActionBar } from './BulkActionBar.jsx';
export { useBulkAction } from './useBulkAction.jsx';
export { RowActionsMenu } from './RowActionsMenu.jsx';
export { EmptyState, ErrorState, NoResultsState } from './DataTableStates.jsx';
export { useDataTableState } from './useDataTableState.js';
export { tablePrefsKey } from './useTablePrefs.js';
export { DATE_PRESETS } from './filterFns.js';

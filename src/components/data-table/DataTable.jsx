import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useHref, useLocation } from 'react-router-dom';
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { isFilterActive, serverFilterValues } from './filterFns.js';
import { actionsColumn, prepareColumns, selectColumn } from './columns.jsx';
import { TableSearchProvider } from './highlight.jsx';
import { useDataTableState } from './useDataTableState.js';
import { useTablePrefs } from './useTablePrefs.js';
import { useTableRows } from './useTableRows.js';
import { useColumnLayout } from './useColumnLayout.js';
import { useRowNavigation } from './useRowNavigation.js';
import { useSavedViewSync } from './useSavedViewSync.js';
import { useTableSelection } from './useTableSelection.js';
import { buildDisplayItems } from './grouping.js';
import { DataTableGrid } from './DataTableGrid.jsx';
import { DataTableControls } from './DataTableControls.jsx';
import { DataTablePagination } from './DataTablePagination.jsx';
import { BulkActionBar } from './BulkActionBar.jsx';
import { EmptyState, ErrorState, NoResultsState } from './DataTableStates.jsx';

const DEFAULT_PAGE_SIZE = 25;

function defaultGetRowId(record, index) {
  return record.id ?? index;
}

/**
 * The one table for every list in the app (docs/ARCHITECTURE.md §7). See
 * index.js for the full prop list. Preferences and saved views are kept per
 * signed-in user, so the inner table remounts when the user changes.
 */
export function DataTable(props) {
  const userId = useSelector((state) => state.auth?.user?.id);
  const userKey = userId ? String(userId) : 'anonymous';
  return <DataTableView key={`${props.id}:${userKey}`} {...props} userId={userKey} />;
}

// Short lists: three view controls for a handful of rows is more toolbar than table.
const COMPACT_SETTINGS_MAX_ROWS = 10;

function DataTableView({
  id, columns, data = [], getRowId = defaultGetRowId, mode = 'client', onQueryChange, onServerFiltersChange, defaultFilters,
  views, searchFields, rowActions, bulkActions = [],
  selectedId: selectedIdProp, onSelect, onOpen, selectionFollowsFocus = true,
  groupBy, renderGroupHeader, emptyGroupLabel, viewOptions, loading = false, error = null, onRetry, emptyState, scopeNote,
  toolbarExtra, primaryAction, urlNamespace, syncUrl = true, searchPlaceholder, searchShortcut = true,
  virtualizeAbove = 200, ariaLabel, className, now, userId, compactSettings = false
}) {
  const preparedColumns = useMemo(() => prepareColumns(columns), [columns]);
  const filterableColumns = useMemo(() => preparedColumns.filter((column) => column.meta.filter?.type), [preparedColumns]);
  const hasSelectColumn = bulkActions.length > 0;
  const allColumns = useMemo(
    () => [...(hasSelectColumn ? [selectColumn] : []), ...preparedColumns, actionsColumn],
    [hasSelectColumn, preparedColumns]
  );

  const namespace = urlNamespace === true ? id : urlNamespace || undefined;
  const viewIds = views ? views.map((view) => view.id) : undefined;
  const { state, setState, startedWithUrlState, selectionParamKey } = useDataTableState({ columns: preparedColumns, namespace, syncUrl, viewIds, defaultFilters });
  const [prefs, setPrefs] = useTablePrefs(id, userId);
  const savedViews = useSavedViewSync({ tableId: id, userId, columns: preparedColumns, viewIds, state, setState, prefs, setPrefs, startedWithUrlState });

  const defaultView = views ? views.find((view) => view.default) || views[0] : null;
  const activeView = (views && views.find((view) => view.id === state.view)) || defaultView;
  const rows = useTableRows({ data, columns: preparedColumns, views, activeView, search: state.search, filters: state.filters, searchFields, mode, now });
  const layout = useColumnLayout({ columns: preparedColumns, prefs, setPrefs, hasSelectColumn });

  // Links: the current URL with this row selected (TC-TABLE-06).
  const location = useLocation();
  const pathHref = useHref(location.pathname);
  function getRecordLink(rowId) {
    const params = new URLSearchParams(location.search);
    params.set(selectionParamKey, rowId);
    return `${window.location.origin}${pathHref}?${params.toString()}`;
  }

  const pageSize = state.pageSize || prefs.pageSize || DEFAULT_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(rows.visibleRecords.length / pageSize));
  const pageIndex = Math.min(state.page - 1, pageCount - 1);
  const [rowSelection, setRowSelection] = useState({});

  const table = useReactTable({
    data: rows.visibleRecords,
    columns: allColumns,
    getRowId: (record, index) => String(getRowId(record, index)),
    state: {
      sorting: state.sort,
      pagination: { pageIndex, pageSize },
      rowSelection,
      columnVisibility: layout.columnVisibility,
      columnOrder: layout.columnOrder,
      columnSizing: layout.columnSizing,
      columnPinning: layout.columnPinning
    },
    onSortingChange: (updater) => setState((current) => ({ sort: typeof updater === 'function' ? updater(current.sort) : updater, page: 1 })),
    onPaginationChange: () => {},
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: layout.onColumnVisibilityChange,
    onColumnSizingChange: layout.onColumnSizingChange,
    enableRowSelection: hasSelectColumn,
    enableMultiSort: true,
    isMultiSortEvent: (event) => event.shiftKey,
    columnResizeMode: 'onChange',
    autoResetPageIndex: false,
    manualFiltering: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    meta: { rowActions, getRecordLink, showChevron: Boolean(onOpen || onSelect) }
  });

  const isVirtual = rows.visibleRecords.length > virtualizeAbove;
  const isPaged = !isVirtual && !groupBy;
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set());
  const sourceRows = isPaged ? table.getRowModel().rows : table.getPrePaginationRowModel().rows;
  const items = buildDisplayItems(sourceRows, groupBy, preparedColumns, collapsedGroups, emptyGroupLabel);

  const { selectedId, selectRowById, openRowById } = useTableSelection({
    table, data, loading, isPaged, pageSize, state, setState, selectedIdProp, onSelect, onOpen
  });

  // Server-filtered tables (audit log) fetch on open and whenever search, filters or sort change.
  const queryKey = JSON.stringify({ search: state.search, filters: state.filters, sort: state.sort });
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;
  useEffect(() => {
    if (mode === 'server-filters') onQueryChangeRef.current?.({ search: state.search, filters: state.filters, sort: state.sort });
  }, [mode, queryKey]);

  // Columns whose filter the server applies (meta.filter.server): the screen
  // hears their values on open and on every change, and sends them with its
  // request (Settings → Audit log, Retention, Analysis runs; review R-15).
  const serverFilters = serverFilterValues(preparedColumns, state.filters);
  const serverFiltersKey = JSON.stringify(serverFilters);
  const onServerFiltersChangeRef = useRef(onServerFiltersChange);
  onServerFiltersChangeRef.current = onServerFiltersChange;
  useEffect(() => {
    onServerFiltersChangeRef.current?.(serverFilters);
  }, [serverFiltersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollRef = useRef(null);
  const virtualizerRef = useRef(null);
  const navigation = useRowNavigation({
    items,
    selectedId,
    selectionFollowsFocus,
    onSelectRow: selectRowById,
    onOpenRow: openRowById,
    onToggleChecked: hasSelectColumn ? (row) => row.toggleSelected() : null,
    scrollRef,
    virtualizerRef
  });

  const hasActiveFilters = filterableColumns.some((column) => isFilterActive(column.meta.filter.type, state.filters[column.id]));
  const allView = views ? views.find((view) => typeof view.filter !== 'function') : null;
  const canSearchAllViews = Boolean(allView && activeView && activeView.id !== allView.id);

  function setView(viewId) {
    setState({ view: defaultView && viewId === defaultView.id ? null : viewId, page: 1 });
  }

  function clearSearchAndFilters() {
    setState({ search: '', filters: {}, page: 1 });
  }

  let stateBlock = null;
  if (!loading && error) {
    stateBlock = <ErrorState error={error} onRetry={onRetry} />;
  } else if (!loading && data.length === 0 && !(mode === 'server-filters' && (state.search || hasActiveFilters))) {
    stateBlock = <EmptyState emptyState={emptyState} />;
  } else if (!loading && rows.visibleRecords.length === 0) {
    stateBlock = (
      <NoResultsState
        search={state.search}
        onClearFilters={clearSearchAndFilters}
        onSearchAllViews={canSearchAllViews ? () => setView(allView.id) : null}
        allViewsLabel={allView?.searchLabel}
      />
    );
  }

  const selectedRecords = table.getSelectedRowModel().rows.map((row) => row.original);

  return (
    <TableSearchProvider query={state.search} searchColumnIds={rows.searchColumnIds}>
      <div className={cn('flex h-full min-h-0 min-w-0 flex-col bg-card', className)} data-table-id={id} data-density={prefs.density}>
        <DataTableControls
          tableId={id}
          userId={userId}
          views={views}
          viewCounts={rows.viewCounts}
          activeViewId={activeView?.id}
          onViewChange={setView}
          search={state.search}
          onSearchChange={(query) => setState({ search: query, page: 1 })}
          searchPlaceholder={searchPlaceholder}
          searchShortcut={searchShortcut}
          filterableColumns={filterableColumns}
          filters={state.filters}
          getOptions={rows.getOptions}
          showCounts={mode !== 'server-filters'}
          onFilterChange={(columnId, value) => setState((current) => {
            const filters = { ...current.filters };
            if (value === null) delete filters[columnId];
            else filters[columnId] = value;
            return { filters, page: 1 };
          })}
          onClearAll={clearSearchAndFilters}
          hasActiveFilters={hasActiveFilters}
          savedViews={savedViews}
          layout={layout}
          prefs={prefs}
          onDensityChange={(density) => setPrefs({ density })}
          toolbarExtra={toolbarExtra}
          primaryAction={primaryAction}
          scopeNote={scopeNote}
          compactSettings={compactSettings && data.length <= COMPACT_SETTINGS_MAX_ROWS}
          viewOptions={viewOptions}
        />
        <DataTableGrid
          table={table}
          items={items}
          virtual={isVirtual}
          density={prefs.density}
          loading={loading}
          selectedId={selectedId}
          tabStopRowId={navigation.tabStopRowId}
          scrollRef={scrollRef}
          virtualizerRef={virtualizerRef}
          onRowClick={navigation.handleRowClick}
          onRowKeyDown={navigation.handleRowKeyDown}
          renderGroupHeader={renderGroupHeader}
          onToggleGroup={(key) => setCollapsedGroups((current) => {
            const next = new Set(current);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
          })}
          ariaLabel={ariaLabel}
        >
          {stateBlock}
        </DataTableGrid>
        <BulkActionBar selectedRecords={selectedRecords} actions={bulkActions} onClear={() => setRowSelection({})} />
        {!stateBlock && !loading && (
          <DataTablePagination
            // Grouped and virtualised lists are not paged; the footer shows the row count.
            virtual={!isPaged}
            totalRows={rows.visibleRecords.length}
            pageIndex={pageIndex}
            pageSize={pageSize}
            pageCount={pageCount}
            onPageChange={(nextIndex) => setState({ page: nextIndex + 1 })}
            onPageSizeChange={(size) => {
              setPrefs({ pageSize: size });
              setState({ pageSize: size === DEFAULT_PAGE_SIZE ? null : size, page: 1 });
            }}
          />
        )}
      </div>
    </TableSearchProvider>
  );
}

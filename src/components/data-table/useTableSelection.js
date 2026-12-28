import { useEffect, useRef } from 'react';

/**
 * The selected row (the one the detail pane shows, not the bulk checkboxes).
 * Controlled when the screen passes `selectedId` (ListDetailLayout), kept in
 * the table state otherwise; mirrored to ?sel= either way so links carry it.
 * A link's ?sel= is handed to the screen through onSelect once data loads,
 * and the table pages to the row.
 */
export function useTableSelection({ table, data, loading, isPaged, pageSize, state, setState, selectedIdProp, onSelect, onOpen }) {
  const isControlled = selectedIdProp !== undefined;
  const selectedId = isControlled ? selectedIdProp : state.selectedId;
  const restoreRef = useRef({ pending: Boolean(state.selectedId), rowId: state.selectedId, hadPage: state.page > 1 });

  // table.getRow throws for an unknown id; a stale id (a link to a deleted record) is normal here.
  function findRow(rowId) {
    return table.getCoreRowModel().rowsById[rowId] || null;
  }

  function selectRowById(rowId) {
    const row = findRow(rowId);
    if (!row) return;
    if (!isControlled) setState({ selectedId: rowId });
    onSelect?.(row.original);
  }

  function openRowById(rowId) {
    const row = findRow(rowId);
    if (!row) return;
    selectRowById(rowId);
    onOpen?.(row.original);
  }

  // Runs when data arrives (not on every render): restores the link's selection once.
  useEffect(() => {
    const restore = restoreRef.current;
    if (!restore.pending || loading || data.length === 0) return;
    restore.pending = false;
    const sortedRows = table.getPrePaginationRowModel().rows;
    const index = sortedRows.findIndex((row) => row.id === restore.rowId);
    if (index === -1) return;
    if (selectedIdProp == null) onSelect?.(sortedRows[index].original);
    const targetPage = Math.floor(index / pageSize) + 1;
    if (isPaged && !restore.hadPage && targetPage !== state.page) setState({ page: targetPage });
  }, [loading, data]);

  // Runs when ?sel= changes from outside the table while the screen stays
  // open (⌘K opening another record of this screen, Back): selects that row.
  // The table's own changes already match `selectedId`, so they do nothing here.
  const lastUrlSelectionRef = useRef(state.selectedId);
  useEffect(() => {
    if (state.selectedId === lastUrlSelectionRef.current) return;
    lastUrlSelectionRef.current = state.selectedId;
    if (restoreRef.current.pending || !state.selectedId || state.selectedId === selectedId) return;
    const sortedRows = table.getPrePaginationRowModel().rows;
    const index = sortedRows.findIndex((row) => row.id === state.selectedId);
    if (index === -1) return;
    onSelect?.(sortedRows[index].original);
    const targetPage = Math.floor(index / pageSize) + 1;
    if (isPaged && targetPage !== state.page) setState({ page: targetPage });
  }, [state.selectedId]);

  // Runs when the screen changes the controlled selection: writes it to ?sel=.
  useEffect(() => {
    if (!isControlled || restoreRef.current.pending) return;
    const nextId = selectedIdProp ?? null;
    if (nextId !== state.selectedId) setState({ selectedId: nextId });
  }, [selectedIdProp]);

  return { selectedId, selectRowById, openRowById };
}

import { useMemo } from 'react';
import { ACTIONS_COLUMN_ID, SELECT_COLUMN_ID } from './columns.jsx';

function resolveUpdater(updater, current) {
  return typeof updater === 'function' ? updater(current) : updater;
}

/**
 * Column order, visibility, widths and pinning, derived from the remembered
 * preferences, plus the handlers the Columns menu and TanStack call.
 * Columns added to a screen later appear at the end of a remembered order.
 */
export function useColumnLayout({ columns, prefs, setPrefs, hasSelectColumn }) {
  const dataOrder = useMemo(() => {
    const knownIds = columns.map((column) => column.id);
    const order = prefs.columnOrder.filter((columnId) => knownIds.includes(columnId));
    for (const columnId of knownIds) {
      if (!order.includes(columnId)) order.push(columnId);
    }
    return order;
  }, [columns, prefs.columnOrder]);

  const columnVisibility = useMemo(() => {
    const visibility = {};
    for (const column of columns) {
      if (column.meta.defaultHidden) visibility[column.id] = false;
    }
    return { ...visibility, ...prefs.columnVisibility };
  }, [columns, prefs.columnVisibility]);

  const columnPinning = useMemo(() => {
    const left = hasSelectColumn ? [SELECT_COLUMN_ID] : [];
    const firstVisibleId = dataOrder.find((columnId) => columnVisibility[columnId] !== false);
    if (prefs.pinFirstColumn && firstVisibleId) left.push(firstVisibleId);
    for (const columnId of dataOrder) {
      const column = columns.find((candidate) => candidate.id === columnId);
      if (column.meta.pinned && !left.includes(columnId)) left.push(columnId);
    }
    return { left, right: [ACTIONS_COLUMN_ID] };
  }, [columns, dataOrder, columnVisibility, prefs.pinFirstColumn, hasSelectColumn]);

  const columnOrder = useMemo(
    () => [...(hasSelectColumn ? [SELECT_COLUMN_ID] : []), ...dataOrder, ACTIONS_COLUMN_ID],
    [dataOrder, hasSelectColumn]
  );

  const menuColumns = dataOrder.map((columnId) => {
    const column = columns.find((candidate) => candidate.id === columnId);
    return { id: columnId, label: column.meta.label, visible: columnVisibility[columnId] !== false, canHide: column.enableHiding !== false };
  });

  function onColumnVisibilityChange(updater) {
    setPrefs((current) => ({ columnVisibility: resolveUpdater(updater, { ...columnVisibility, ...current.columnVisibility }) }));
  }

  function onColumnSizingChange(updater) {
    setPrefs((current) => ({ columnSizing: resolveUpdater(updater, current.columnSizing) }));
  }

  function toggleVisibility(columnId, visible) {
    setPrefs((current) => ({ columnVisibility: { ...current.columnVisibility, [columnId]: visible } }));
  }

  function moveColumn(columnId, direction) {
    const order = [...dataOrder];
    const index = order.indexOf(columnId);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= order.length) return;
    order[index] = order[target];
    order[target] = columnId;
    setPrefs({ columnOrder: order });
  }

  function resetColumns() {
    setPrefs({ columnOrder: [], columnVisibility: {}, columnSizing: {}, pinFirstColumn: true });
  }

  function setPinFirstColumn(pinned) {
    setPrefs({ pinFirstColumn: pinned });
  }

  return {
    columnOrder, columnVisibility, columnPinning, columnSizing: prefs.columnSizing, menuColumns,
    onColumnVisibilityChange, onColumnSizingChange, toggleVisibility, moveColumn, resetColumns, setPinFirstColumn
  };
}

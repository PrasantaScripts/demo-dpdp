import { useEffect, useRef, useState } from 'react';
import { isInteractiveTarget } from './DataTableRow.jsx';

/**
 * Keyboard and pointer behaviour of the rows (roving tabindex):
 * ↑ / ↓ / Home / End move the focus (and, by default, the selection), Enter
 * opens, Space ticks the row's checkbox when the table has bulk actions.
 * The focused and selected rows are kept in view with block 'nearest', so
 * the list only scrolls when the row would leave it.
 */
export function useRowNavigation({
  items, selectedId, selectionFollowsFocus, onSelectRow, onOpenRow, onToggleChecked, scrollRef, virtualizerRef
}) {
  const [focusedRowId, setFocusedRowId] = useState(null);
  const pendingFocusRef = useRef(null);

  const rowIds = [];
  const itemIndexById = new Map();
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (item.kind !== 'row') continue;
    rowIds.push(item.row.id);
    itemIndexById.set(item.row.id, index);
  }

  let tabStopRowId = rowIds.length > 0 ? rowIds[0] : null;
  if (focusedRowId && itemIndexById.has(focusedRowId)) tabStopRowId = focusedRowId;
  else if (selectedId && itemIndexById.has(selectedId)) tabStopRowId = selectedId;

  function findRowElement(rowId) {
    const container = scrollRef.current;
    if (!container) return null;
    for (const element of container.querySelectorAll('tr[data-row-id]')) {
      if (element.getAttribute('data-row-id') === rowId) return element;
    }
    return null;
  }

  // Returns false when the row is not rendered yet (a virtualised list); the
  // virtualiser is asked to scroll to it and the next render tries again.
  function bringIntoView(rowId, { focus }) {
    const element = findRowElement(rowId);
    if (!element) {
      const index = itemIndexById.get(rowId);
      if (index !== undefined && virtualizerRef.current) virtualizerRef.current.scrollToIndex(index, { align: 'auto' });
      return false;
    }
    if (focus) element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'nearest' });
    return true;
  }

  // Runs after every render: finishes a keyboard move once its row exists.
  useEffect(() => {
    const rowId = pendingFocusRef.current;
    if (rowId && bringIntoView(rowId, { focus: true })) pendingFocusRef.current = null;
  });

  // A selection made elsewhere (the detail pane, a deep link) stays in view.
  useEffect(() => {
    if (selectedId && itemIndexById.has(selectedId)) bringIntoView(selectedId, { focus: false });
  }, [selectedId]);

  function moveFocusTo(rowId) {
    setFocusedRowId(rowId);
    pendingFocusRef.current = rowId;
    if (selectionFollowsFocus) onSelectRow(rowId);
  }

  function handleRowKeyDown(event, row) {
    // Keys pressed inside a control in the row (checkbox, menu) are its own.
    if (event.target !== event.currentTarget) return;
    const index = rowIds.indexOf(row.id);
    let nextIndex = null;
    switch (event.key) {
      case 'ArrowDown': nextIndex = Math.min(rowIds.length - 1, index + 1); break;
      case 'ArrowUp': nextIndex = Math.max(0, index - 1); break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = rowIds.length - 1; break;
      case 'Enter':
        event.preventDefault();
        onOpenRow(row.id);
        return;
      case ' ':
        if (onToggleChecked) {
          event.preventDefault();
          onToggleChecked(row);
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    if (nextIndex !== index) moveFocusTo(rowIds[nextIndex]);
  }

  function handleRowClick(event, row) {
    if (isInteractiveTarget(event)) return;
    setFocusedRowId(row.id);
    onSelectRow(row.id);
  }

  return { tabStopRowId, handleRowKeyDown, handleRowClick };
}

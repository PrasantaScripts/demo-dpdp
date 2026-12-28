import React from 'react';
import { flexRender } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { pinnedCellStyle, pinnedEdgeClass } from './pinning.js';

const RESIZE_STEP = 16;

function SortIndicator({ direction, position }) {
  if (!direction) {
    return <ArrowUpDown className="size-3.5 opacity-0 transition-opacity group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100" aria-hidden="true" />;
  }
  const Icon = direction === 'asc' ? ArrowUp : ArrowDown;
  return (
    <span className="inline-flex items-center text-foreground" data-sort-indicator={direction}>
      <Icon className="size-3.5" aria-hidden="true" />
      {position !== null && <span className="text-xs tabular-nums">{position + 1}</span>}
    </span>
  );
}

// Drag to resize, or focus the handle and use ← / →.
function ResizeHandle({ header, label }) {
  const column = header.column;
  function onKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP;
    const minSize = column.columnDef.minSize ?? 60;
    const maxSize = column.columnDef.maxSize ?? 800;
    const nextSize = Math.min(maxSize, Math.max(minSize, column.getSize() + delta));
    header.getContext().table.setColumnSizing((current) => ({ ...current, [column.id]: nextSize }));
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label ? `Resize ${label} column` : 'Resize column'}
      aria-valuenow={column.getSize()}
      tabIndex={0}
      onMouseDown={header.getResizeHandler()}
      onTouchStart={header.getResizeHandler()}
      onKeyDown={onKeyDown}
      onClick={(event) => event.stopPropagation()}
      className={cn(
        'absolute right-0 top-0 h-full w-1.5 cursor-col-resize select-none touch-none hover:bg-input focus-visible:bg-ring focus-visible:outline-none',
        column.getIsResizing() && 'bg-ring'
      )}
    />
  );
}

/** One header cell: label, sort button (Shift-click adds a sort key) and resize handle. */
export function DataTableHeaderCell({ header }) {
  const column = header.column;
  const meta = column.columnDef.meta || {};
  // The header's name is its visible text ("Due", "Transfer"), so a screen
  // reader hears what is on screen (R-18, WCAG 2.5.3); the longer meta.label
  // ("Due in (days)") names the column in menus and filter chips.
  // A header drawn by a function (the select-all box, the empty actions
  // column) is named by its own content: never by the raw column id.
  const visibleHeader = typeof column.columnDef.header === 'string' ? column.columnDef.header : null;
  const label = visibleHeader || meta.label || null;
  const direction = column.getIsSorted();
  const sortCount = header.getContext().table.getState().sorting.length;
  const position = direction && sortCount > 1 ? column.getSortIndex() : null;
  const alignRight = meta.align === 'right';
  const content = header.isPlaceholder ? null : flexRender(column.columnDef.header, header.getContext());

  let ariaSort;
  if (direction === 'asc') ariaSort = 'ascending';
  else if (direction === 'desc') ariaSort = 'descending';

  return (
    <th
      scope="col"
      // An explicit name, so the resize handle's own label ("Resize … column")
      // is not read as part of the column header.
      aria-label={label || undefined}
      aria-sort={ariaSort}
      style={pinnedCellStyle(column)}
      className={cn(
        'relative h-8 whitespace-nowrap border-b border-border bg-muted px-3 text-left align-middle text-xs font-medium text-muted-foreground',
        alignRight && 'text-right',
        meta.kit && 'px-2',
        pinnedEdgeClass(column)
      )}
    >
      {column.getCanSort() ? (
        <button
          type="button"
          onClick={column.getToggleSortingHandler()}
          title="Sort. Shift-click to sort by more than one column."
          className={cn(
            'group/sort -mx-1 inline-flex h-6 max-w-full items-center gap-1 px-1 state-layer hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
            alignRight && 'flex-row-reverse'
          )}
        >
          <span className="truncate">{content}</span>
          <SortIndicator direction={direction} position={position} />
        </button>
      ) : (
        content
      )}
      {column.getCanResize() && <ResizeHandle header={header} label={label} />}
    </th>
  );
}

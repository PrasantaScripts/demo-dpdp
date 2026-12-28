import React from 'react';
import { flexRender } from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { pinnedCellStyle, pinnedEdgeClass } from './pinning.js';

// State layers are painted as a background image over the opaque card colour,
// so pinned cells stay opaque while still showing hover and selection (§2.5).
const HOVER_LAYER = 'group-hover:[background-image:linear-gradient(var(--state-hover),var(--state-hover))]';
const SELECTED_LAYER = '[background-image:linear-gradient(var(--state-selected),var(--state-selected))]';

// Clicks on controls inside a row (checkbox, menu, links) do not select it.
const INTERACTIVE_SELECTOR = 'a,button,input,label,select,textarea,[role="checkbox"],[role="menu"],[role="menuitem"],[role="separator"]';

export function isInteractiveTarget(event) {
  const target = event.target;
  if (!target || typeof target.closest !== 'function') return false;
  // React bubbles events from portals (an open row menu) through the row too.
  if (!event.currentTarget.contains(target)) return true;
  const interactive = target.closest(INTERACTIVE_SELECTOR);
  return Boolean(interactive && event.currentTarget.contains(interactive));
}

/**
 * One data row. It is a roving-tabindex stop: only the focused row has
 * tabIndex 0, the table moves focus with ↑ / ↓ (see DataTable).
 *
 * Memoised: scrolling a virtualised list re-renders only the grid, with the
 * same props for the rows already on screen, so only the rows scrolling in
 * are drawn (TC-TABLE-04). Any change in the table re-renders DataTable,
 * which passes new handlers, so every row still updates then.
 */
export const DataTableRow = React.memo(function DataTableRow({
  row, isSelected, isTabStop, density, onRowClick, onRowKeyDown, virtualIndex
}) {
  const visibleCells = row.getVisibleCells();
  return (
    <tr
      data-row-id={row.id}
      data-index={virtualIndex}
      data-state={isSelected ? 'selected' : undefined}
      aria-selected={isSelected}
      tabIndex={isTabStop ? 0 : -1}
      onClick={(event) => onRowClick(event, row)}
      onKeyDown={(event) => onRowKeyDown(event, row)}
      className={cn(
        'group scroll-mt-8 cursor-pointer outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        density === 'compact' ? 'h-9' : 'h-11'
      )}
    >
      {visibleCells.map((cell, cellIndex) => {
        const meta = cell.column.columnDef.meta || {};
        const isFirstCell = cellIndex === 0;
        return (
          <td
            key={cell.id}
            style={pinnedCellStyle(cell.column)}
            className={cn(
              'border-b border-border bg-card px-3 align-middle text-sm text-foreground',
              // Compact rows are 36px: the 28px row-menu button plus py-1 and
              // the border made them 37px, so compact cells pad less.
              density === 'compact' ? 'py-0.5' : 'py-1',
              isSelected ? SELECTED_LAYER : HOVER_LAYER,
              // The selected row's 2px primary leading indicator (DESIGN.md §2.5).
              isSelected && isFirstCell && 'relative before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary before:content-[""]',
              meta.kit && 'px-2',
              meta.align === 'right' && 'text-right tabular-nums',
              meta.mono && 'font-mono text-xs',
              meta.wrap ? 'whitespace-normal break-words' : 'truncate',
              pinnedEdgeClass(cell.column)
            )}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </td>
        );
      })}
    </tr>
  );
});

import React, { useEffect, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { DataTableHeaderCell } from './DataTableHeaderCell.jsx';
import { DataTableRow } from './DataTableRow.jsx';
import { SkeletonRows } from './DataTableStates.jsx';
import { cn } from '@/lib/utils';

const ROW_HEIGHT = { comfortable: 44, compact: 36 };

// A group header is as tall as a row, so a virtualised list (which estimates
// every item at the row height) stays exact when grouped.
function GroupHeaderRow({ item, columnCount, density, renderGroupHeader, onToggleGroup }) {
  const Chevron = item.collapsed ? ChevronRight : ChevronDown;
  return (
    <tr data-group-row={item.key}>
      <td colSpan={columnCount} className={cn('border-b border-border bg-muted/50 px-2 align-middle', density === 'compact' ? 'h-9' : 'h-11')}>
        <button
          type="button"
          aria-expanded={!item.collapsed}
          onClick={() => onToggleGroup(item.key)}
          className="inline-flex h-7 items-center gap-1.5 px-1 text-sm font-medium text-foreground state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Chevron className="size-4 text-muted-foreground" aria-hidden="true" />
          {renderGroupHeader ? renderGroupHeader(item) : item.label}
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{item.count}</span>
        </button>
      </td>
    </tr>
  );
}

function SpacerRow({ height, columnCount }) {
  if (height <= 0) return null;
  return (
    <tr aria-hidden="true">
      <td colSpan={columnCount} style={{ height, padding: 0, border: 0 }} />
    </tr>
  );
}

/**
 * The table itself, inside its own scroll container: sticky header row,
 * rows (paged, or virtualised by TanStack Virtual for long lists), group
 * headers, and the loading skeleton. `children` render under the table
 * (empty, error and no-results states).
 *
 * A plain table (role "table", review R-18): rows are focusable and move with
 * ↑ / ↓ / Enter, but cells are not, so it does not claim the grid role's
 * cell-by-cell arrow navigation.
 */
export function DataTableGrid({
  table, items, virtual, density, loading, selectedId, tabStopRowId, scrollRef, virtualizerRef,
  onRowClick, onRowKeyDown, renderGroupHeader, onToggleGroup, ariaLabel, children
}) {
  const visibleColumns = table.getVisibleLeafColumns();
  const rowHeight = ROW_HEIGHT[density] || ROW_HEIGHT.comfortable;

  const virtualizer = useVirtualizer({
    count: virtual ? items.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
    // jsdom and the first paint have no layout yet; assume a typical pane.
    initialRect: { width: 1024, height: 720 }
  });
  if (virtualizerRef) virtualizerRef.current = virtual ? virtualizer : null;

  useEffect(() => {
    virtualizer.measure();
  }, [rowHeight, virtualizer]);

  function renderItem(item, index) {
    if (item.kind === 'group') {
      return (
        <GroupHeaderRow
          key={`group:${item.key}`}
          item={item}
          columnCount={visibleColumns.length}
          density={density}
          renderGroupHeader={renderGroupHeader}
          onToggleGroup={onToggleGroup}
        />
      );
    }
    return (
      <DataTableRow
        key={item.row.id}
        row={item.row}
        virtualIndex={virtual ? index : undefined}
        isSelected={item.row.id === selectedId}
        isTabStop={item.row.id === tabStopRowId}
        density={density}
        onRowClick={onRowClick}
        onRowKeyDown={onRowKeyDown}
      />
    );
  }

  let body;
  if (loading) {
    body = <SkeletonRows columns={visibleColumns} density={density} />;
  } else if (virtual) {
    const virtualItems = virtualizer.getVirtualItems();
    const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
    const paddingBottom = virtualItems.length > 0 ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end : 0;
    body = (
      <>
        <SpacerRow height={paddingTop} columnCount={visibleColumns.length} />
        {virtualItems.map((virtualItem) => renderItem(items[virtualItem.index], virtualItem.index))}
        <SpacerRow height={paddingBottom} columnCount={visibleColumns.length} />
      </>
    );
  } else {
    body = items.map((item, index) => renderItem(item, index));
  }

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} className="relative min-h-0 min-w-0 flex-1 overflow-auto" data-table-scroll="">
        <GridTable
          table={table}
          virtual={virtual}
          items={items}
          loading={loading}
          ariaLabel={ariaLabel}
          body={body}
        />
        {children}
      </div>
      <ScrollEdgeFade scrollRef={scrollRef} rightInset={table.getRightTotalSize()} />
    </div>
  );
}

/**
 * A soft fade at the right edge while the table scrolls sideways and more
 * columns sit past the edge (review R-03): the cue that the list goes on.
 * It sits just left of the pinned actions column and clear of the scrollbar,
 * and never takes clicks.
 */
function ScrollEdgeFade({ scrollRef, rightInset }) {
  const [edge, setEdge] = useState(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    function measure() {
      const hiddenToTheRight = element.scrollWidth - element.clientWidth - element.scrollLeft;
      if (hiddenToTheRight <= 1) {
        setEdge(null);
        return;
      }
      setEdge({
        right: rightInset + (element.offsetWidth - element.clientWidth),
        bottom: element.offsetHeight - element.clientHeight
      });
    }
    measure();
    element.addEventListener('scroll', measure, { passive: true });
    const observer = new window.ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => {
      element.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [scrollRef, rightInset]);

  if (!edge) return null;
  return (
    <div
      aria-hidden="true"
      data-scroll-fade=""
      className="pointer-events-none absolute top-0 z-30 w-8 bg-gradient-to-r from-transparent to-card"
      style={{ right: edge.right, bottom: edge.bottom }}
    />
  );
}

function GridTable({ table, virtual, items, loading, ariaLabel, body }) {
  return (
    <table
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      aria-rowcount={virtual ? items.length + 1 : undefined}
      className="table-fixed border-separate border-spacing-0"
      style={{ width: table.getTotalSize(), minWidth: '100%' }}
    >
      <thead className="sticky top-0 z-20">
        {table.getHeaderGroups().map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => <DataTableHeaderCell key={header.id} header={header} />)}
          </tr>
        ))}
      </thead>
      <tbody>{body}</tbody>
    </table>
  );
}

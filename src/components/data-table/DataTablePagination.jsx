import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';
import { PAGE_SIZES } from '@/lib/tableUrlState.js';

function formatCount(number) {
  return number.toLocaleString('en-IN');
}

/**
 * The sticky footer: "26–50 of 312", rows per page (25 / 50 / 100) and
 * previous / next. A virtualised list shows only the row count.
 */
export function DataTablePagination({ totalRows, pageIndex, pageSize, pageCount, onPageChange, onPageSizeChange, virtual }) {
  if (virtual) {
    return (
      <div className="flex h-10 shrink-0 items-center border-t border-border px-3 text-xs tabular-nums text-muted-foreground">
        {formatCount(totalRows)} rows
      </div>
    );
  }

  const firstRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const lastRow = Math.min(totalRows, (pageIndex + 1) * pageSize);
  const lastPageIndex = Math.max(0, pageCount - 1);

  return (
    <div className="flex h-10 shrink-0 flex-wrap items-center gap-3 border-t border-border px-3 text-xs text-muted-foreground" role="navigation" aria-label="Pagination">
      <span className="tabular-nums" aria-live="polite">
        {formatCount(firstRow)}–{formatCount(lastRow)} of {formatCount(totalRows)}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <span>Rows per page</span>
        <ToggleGroup
          type="single"
          value={String(pageSize)}
          onValueChange={(next) => { if (next) onPageSizeChange(Number(next)); }}
          aria-label="Rows per page"
          className="h-7 gap-0 border border-input"
        >
          {PAGE_SIZES.map((size, index) => (
            <ToggleGroupItem key={size} value={String(size)} size="sm" className={index > 0 ? 'h-full min-w-8 border-l border-input px-2 text-xs tabular-nums' : 'h-full min-w-8 px-2 text-xs tabular-nums'}>
              {size}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex items-center gap-1">
        <span className="tabular-nums">Page {formatCount(pageIndex + 1)} of {formatCount(lastPageIndex + 1)}</span>
        <Button variant="ghost" size="icon-sm" className="size-7" aria-label="Previous page" disabled={pageIndex === 0} onClick={() => onPageChange(pageIndex - 1)}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon-sm" className="size-7" aria-label="Next page" disabled={pageIndex >= lastPageIndex} onClick={() => onPageChange(pageIndex + 1)}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

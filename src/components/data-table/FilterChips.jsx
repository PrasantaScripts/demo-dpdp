import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { describeFilterValue, isFilterActive } from './filterFns.js';

/**
 * Applied filters as square chips ("Severity: High, Critical ✕"). The chip
 * text reopens that filter's editor; ✕ removes it; "Clear all" removes every
 * filter and the search.
 */
export function FilterChips({ columns, filters, hasSearch, onEdit, onRemove, onClearAll }) {
  const applied = [];
  for (const column of columns) {
    const value = filters[column.id];
    if (isFilterActive(column.meta.filter.type, value)) applied.push({ column, value });
  }
  if (applied.length === 0 && !hasSearch) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Applied filters">
      {applied.map(({ column, value }) => {
        const description = describeFilterValue(column, value);
        return (
          <span key={column.id} className="inline-flex h-7 items-center border border-input bg-card text-sm" data-filter-chip={column.id}>
            <button
              type="button"
              onClick={() => onEdit(column.id)}
              className="flex h-full items-center gap-1 px-2 state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="text-muted-foreground">{column.meta.label}:</span>
              <span className="max-w-[16rem] truncate">{description}</span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(column.id)}
              aria-label={`Remove ${column.meta.label} filter`}
              className="flex h-full w-6 items-center justify-center border-l border-border text-muted-foreground state-layer hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        );
      })}
      <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground" onClick={onClearAll}>
        Clear all
      </Button>
    </div>
  );
}

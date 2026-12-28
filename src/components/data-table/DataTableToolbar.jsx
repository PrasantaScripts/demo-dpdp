import React from 'react';
import { Info } from 'lucide-react';

/**
 * Toolbar layout (DESIGN.md §6): views · search · Add filter · extras on the
 * left; saved views, columns, density and the one primary action on the
 * right; applied-filter chips and the scope note on a second line. It sits
 * above the table's own scroll container, so it never scrolls away.
 */
export function DataTableToolbar({ views, search, filter, extra, settings, primaryAction, chips, scopeNote }) {
  const hasSecondLine = Boolean(chips) || Boolean(scopeNote);
  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-card px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {views}
        {views && <div className="h-5 w-px bg-border" aria-hidden="true" />}
        {search}
        {filter}
        {extra}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {settings}
          {primaryAction}
        </div>
      </div>
      {hasSecondLine && (
        <div className="flex flex-wrap items-center gap-2">
          {chips}
          {scopeNote && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground" data-scope-note="">
              <Info className="size-3.5" aria-hidden="true" />
              {scopeNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

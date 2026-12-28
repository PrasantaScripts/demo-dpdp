import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Calendar, ChevronRight, CircleDot, Hash, ListFilter, ListChecks, ToggleLeft } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/primitives/popover.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { cn } from '@/lib/utils';
import { isFilterActive } from './filterFns.js';

// The filter editors (and the calendar behind the date one, with
// react-day-picker) are their own chunk, so a table screen's first download
// does not include them (docs/BUILD_REPORT.md §2). The chunk is fetched when
// the browser is idle after the table shows, or as soon as someone points at
// or focuses "Add filter", whichever comes first.
let editorModule = null;
let editorRequest = null;
function loadFilterEditorPanel() {
  if (!editorRequest) {
    editorRequest = import('./FilterEditorPanel.jsx').then((module) => {
      editorModule = module;
      return module;
    });
  }
  return editorRequest;
}
const LazyFilterEditorPanel = lazy(() => loadFilterEditorPanel().then((module) => ({ default: module.FilterEditorPanel })));

// What the popover shows while the editor chunk is still downloading.
function EditorLoading() {
  return (
    <div role="status" className="flex w-72 items-center border-l border-border p-3 text-sm text-muted-foreground">
      Loading…
    </div>
  );
}

// Renders the editor straight away when its chunk is already here (the usual
// case), otherwise through Suspense. Decided once per mount, so a panel that
// started lazily never remounts and loses its draft.
function FilterEditorSlot(props) {
  const [loadedModule] = useState(() => editorModule);
  if (loadedModule) {
    const { FilterEditorPanel } = loadedModule;
    return <FilterEditorPanel {...props} />;
  }
  return (
    <Suspense fallback={<EditorLoading />}>
      <LazyFilterEditorPanel {...props} />
    </Suspense>
  );
}

// Fetch the editor chunk once the browser has nothing else to do.
function usePrefetchFilterEditors(enabled) {
  useEffect(() => {
    if (!enabled || editorModule) return undefined;
    // Safari has no requestIdleCallback; a short timeout does the same job there.
    if (typeof window.requestIdleCallback === 'function') {
      const idleHandle = window.requestIdleCallback(() => { loadFilterEditorPanel(); });
      return () => window.cancelIdleCallback(idleHandle);
    }
    const timeoutHandle = window.setTimeout(() => { loadFilterEditorPanel(); }, 1);
    return () => window.clearTimeout(timeoutHandle);
  }, [enabled]);
}

const DEFAULT_ICONS = {
  multi: ListChecks,
  single: CircleDot,
  range: Hash,
  date: Calendar,
  boolean: ToggleLeft
};

function FieldButton({ column, isActive, isApplied, onChoose }) {
  const Icon = column.meta.filter.icon || DEFAULT_ICONS[column.meta.filter.type] || ListFilter;
  return (
    <button
      type="button"
      aria-expanded={isActive}
      onClick={() => onChoose(column.id)}
      className={cn(
        'flex h-8 w-full items-center gap-2 px-2 text-left text-sm state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        isActive && 'bg-[var(--state-selected)]'
      )}
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{column.meta.label}</span>
      {isApplied && (
        <>
          <span className="size-2 shrink-0 bg-primary" aria-hidden="true" />
          <span className="sr-only">(applied)</span>
        </>
      )}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

/**
 * The cascading "Add filter" popover (DESIGN.md §7): a field list with
 * leading icons and chevrons, and beside it the chosen field's editor.
 * Open state and the chosen field are controlled so a chip can reopen it.
 *
 * @param {{
 *   columns: Array,                    prepared columns that have meta.filter
 *   filters: Object,                   applied values by column id
 *   getOptions: (columnId: string) => { value: string, label: string, count?: number }[],
 *   showCounts: boolean,
 *   onApply: (columnId: string, value: any|null, options: { close: boolean }) => void,
 *   open: boolean, onOpenChange: (open: boolean) => void,
 *   activeColumnId: string|null, onActiveColumnChange: (columnId: string|null) => void
 * }} props
 */
export function FilterBuilder({
  columns, filters, getOptions, showCounts, onApply, open, onOpenChange, activeColumnId, onActiveColumnChange
}) {
  usePrefetchFilterEditors(columns.length > 0);
  if (columns.length === 0) return null;
  const activeColumn = columns.find((column) => column.id === activeColumnId) || null;

  function handleApply(columnId, value, options) {
    onApply(columnId, value);
    if (options.close) onOpenChange(false);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" onPointerEnter={() => loadFilterEditorPanel()} onFocus={() => loadFilterEditorPanel()}>
          <ListFilter aria-hidden="true" />
          Add filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-auto max-w-[calc(100vw-32px)] p-0">
        <div className="w-56 p-1" role="group" aria-label="Filter by">
          <p className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">Filter by</p>
          {columns.map((column) => (
            <FieldButton
              key={column.id}
              column={column}
              isActive={column.id === activeColumnId}
              isApplied={isFilterActive(column.meta.filter.type, filters[column.id])}
              onChoose={onActiveColumnChange}
            />
          ))}
        </div>
        {activeColumn && (
          <FilterEditorSlot
            // A fresh draft each time another field is chosen.
            key={activeColumn.id}
            column={activeColumn}
            appliedValue={filters[activeColumn.id]}
            options={getOptions(activeColumn.id)}
            showCounts={showCounts}
            onApply={handleApply}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

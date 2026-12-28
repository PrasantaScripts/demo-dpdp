import React, { useState } from 'react';
import { DataTableToolbar } from './DataTableToolbar.jsx';
import { DataTableSearch } from './DataTableSearch.jsx';
import { SegmentedViews } from './SegmentedViews.jsx';
import { FilterBuilder } from './FilterBuilder.jsx';
import { FilterChips } from './FilterChips.jsx';
import { SavedViewsMenu } from './SavedViewsMenu.jsx';
import { ColumnsMenu } from './ColumnsMenu.jsx';
import { DensityToggle } from './DensityToggle.jsx';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/primitives/popover.jsx';

/**
 * Saved views, columns and density behind one "View" button: on short lists
 * (R-17), and on tables with view options of their own (Root cause's
 * Group by), which come first in it.
 */
function ViewSettingsPopover({ children }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <SlidersHorizontal aria-hidden="true" />
          View
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-auto flex-wrap items-center gap-2 p-2" aria-label="View settings">
        {children}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Wires the toolbar pieces to the table's state. Owns only the filter
 * popover's open state, so a chip can reopen the popover on its field.
 */
export function DataTableControls({
  tableId, userId, views, viewCounts, activeViewId, onViewChange,
  search, onSearchChange, searchPlaceholder, searchShortcut,
  filterableColumns, filters, getOptions, showCounts, onFilterChange, onClearAll, hasActiveFilters,
  savedViews, layout, prefs, onDensityChange, toolbarExtra, primaryAction, scopeNote, compactSettings = false, viewOptions = null
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilterColumnId, setActiveFilterColumnId] = useState(null);

  function onFilterOpenChange(open) {
    setFilterOpen(open);
    if (!open) setActiveFilterColumnId(null);
  }

  function editFilter(columnId) {
    setActiveFilterColumnId(columnId);
    setFilterOpen(true);
  }

  const showChips = hasActiveFilters || Boolean(search);

  const settingsControls = (
    <>
      <SavedViewsMenu
        tableId={tableId}
        userId={userId}
        activeViewId={savedViews.activeSavedViewId}
        onActiveViewChange={savedViews.setActiveSavedViewId}
        getCurrentState={savedViews.getCurrentState}
        onApply={savedViews.applySavedView}
      />
      <ColumnsMenu
        columns={layout.menuColumns}
        onToggleVisibility={layout.toggleVisibility}
        onMove={layout.moveColumn}
        pinFirstColumn={prefs.pinFirstColumn}
        onPinFirstColumnChange={layout.setPinFirstColumn}
        onReset={layout.resetColumns}
      />
      <DensityToggle value={prefs.density} onChange={onDensityChange} />
    </>
  );

  return (
    <DataTableToolbar
      views={views && views.length > 0 ? (
        <SegmentedViews views={views} counts={viewCounts} value={activeViewId} onChange={onViewChange} />
      ) : null}
      search={(
        <DataTableSearch value={search} onChange={onSearchChange} placeholder={searchPlaceholder} shortcut={searchShortcut} />
      )}
      filter={(
        <FilterBuilder
          columns={filterableColumns}
          filters={filters}
          getOptions={getOptions}
          showCounts={showCounts}
          onApply={onFilterChange}
          open={filterOpen}
          onOpenChange={onFilterOpenChange}
          activeColumnId={activeFilterColumnId}
          onActiveColumnChange={setActiveFilterColumnId}
        />
      )}
      extra={toolbarExtra}
      settings={compactSettings || viewOptions ? <ViewSettingsPopover>{viewOptions}{settingsControls}</ViewSettingsPopover> : settingsControls}
      primaryAction={primaryAction}
      chips={showChips ? (
        <FilterChips
          columns={filterableColumns}
          filters={filters}
          hasSearch={Boolean(search)}
          onEdit={editFilter}
          onRemove={(columnId) => onFilterChange(columnId, null)}
          onClearAll={onClearAll}
        />
      ) : null}
      scopeNote={scopeNote}
    />
  );
}

import React, { createContext, useContext } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery.js';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/primitives/resizable.jsx';
import { Sheet, SheetContent, SheetTitle } from '@/components/primitives/sheet.jsx';
import { cn } from '@/lib/utils.js';

/**
 * List and detail side by side (docs/DESIGN.md §6, docs/ARCHITECTURE.md §5).
 *
 *   <ListDetailLayout
 *     storageKey="dsar"
 *     list={<DataTable … />}
 *     detail={selected ? <DetailPanel … /> : <EmptyState … />}
 *     detailOpen={Boolean(selected)}
 *     onDetailOpenChange={(open) => { if (!open) clearSelection(); }}
 *     detailTitle={selected?.title}
 *   />
 *
 * At 1280px and wider the two panes sit in a resizable split whose sizes are
 * remembered in localStorage['dpdp.split.<storageKey>']. The `detail` prop is
 * always rendered there, so pass an empty state when nothing is selected.
 * Narrower, the list takes the full width and the detail opens in a right
 * Sheet controlled by `detailOpen` / `onDetailOpenChange`.
 */

export const WIDE_LAYOUT_QUERY = '(min-width: 1280px)';

const SPLIT_STORAGE_PREFIX = 'dpdp.split.';
// react-resizable-panels stores under `react-resizable-panels:<autoSaveId>`.
const LIBRARY_KEY_PREFIX = 'react-resizable-panels:';

/** Where a DetailPanel is being shown: 'pane' (split view) or 'sheet' (narrow screens). */
const DetailPresentationContext = createContext('pane');

/** Lets DetailPanel adapt to the sheet, which brings its own close button. */
export function useDetailPresentation() {
  return useContext(DetailPresentationContext);
}

/**
 * Storage for the split sizes: our own key naming, and storage that is
 * blocked or full only means the split is not remembered.
 */
const splitStorage = {
  getItem(libraryKey) {
    try {
      return window.localStorage.getItem(libraryKey.replace(LIBRARY_KEY_PREFIX, ''));
    } catch {
      return null;
    }
  },
  setItem(libraryKey, value) {
    try {
      window.localStorage.setItem(libraryKey.replace(LIBRARY_KEY_PREFIX, ''), value);
    } catch {
      /* not remembered */
    }
  }
};

export function ListDetailLayout({
  list,
  detail,
  detailOpen = false,
  onDetailOpenChange,
  storageKey,
  defaultDetailSize = 44,
  minListSize = 36,
  minDetailSize = 30,
  detailTitle = 'Details',
  className
}) {
  const isWide = useMediaQuery(WIDE_LAYOUT_QUERY);

  if (isWide) {
    return (
      <ResizablePanelGroup
        direction="horizontal"
        autoSaveId={storageKey ? `${SPLIT_STORAGE_PREFIX}${storageKey}` : undefined}
        storage={splitStorage}
        className={cn('min-h-0 min-w-0 flex-1', className)}
        data-slot="list-detail"
        data-layout="split"
      >
        <ResizablePanel
          id="list"
          order={1}
          defaultSize={100 - defaultDetailSize}
          minSize={minListSize}
          className="flex min-h-0 min-w-0 flex-col"
          data-pane="list"
        >
          {list}
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel
          id="detail"
          order={2}
          defaultSize={defaultDetailSize}
          minSize={minDetailSize}
          className="flex min-h-0 min-w-0 flex-col overflow-hidden"
          data-pane="detail"
        >
          <DetailPresentationContext.Provider value="pane">{detail}</DetailPresentationContext.Provider>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  return (
    <div
      className={cn('flex h-full min-h-0 min-w-0 flex-1 flex-col', className)}
      data-slot="list-detail"
      data-layout="sheet"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col" data-pane="list">
        {list}
      </div>
      <Sheet open={detailOpen} onOpenChange={onDetailOpenChange}>
        {/* The detail carries its own visible header, so the sheet title is for screen readers. */}
        <SheetContent aria-describedby={undefined}>
          <SheetTitle className="sr-only">{detailTitle}</SheetTitle>
          <div className="flex min-h-0 flex-1 flex-col" data-pane="detail">
            <DetailPresentationContext.Provider value="sheet">{detail}</DetailPresentationContext.Provider>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { defaultFilter } from 'cmdk';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/primitives/dialog.jsx';
import { useReturnFocus } from '@/components/primitives/returnFocus.js';
import { Command } from '@/components/primitives/command.jsx';
import { matchScore } from './searchSources.js';

// Record items carry this value prefix; their keywords are [id, title, subtitle].
export const RECORD_VALUE_PREFIX = 'record:';

// Pages, settings, actions and help keep cmdk's fuzzy match, scaled down so
// a record whose ID or title contains the query is listed first.
const STATIC_WEIGHT = 0.7;

/**
 * Ranks one palette item for the query. Records match by case-insensitive
 * substring over their ID, title and subtitle (NFC, no transliteration);
 * everything else uses cmdk's own matcher.
 */
export function paletteFilter(value, search, keywords = []) {
  if (value.startsWith(RECORD_VALUE_PREFIX)) {
    const [id = '', title = '', subtitle = ''] = keywords;
    return matchScore({ id, title, subtitle }, search);
  }
  return defaultFilter(value, search, keywords) * STATIC_WEIGHT;
}

/**
 * The command palette's frame: the same surface as the CommandDialog
 * primitive (near the top of the viewport, `data-overlay="command"`), with
 * the record-aware filter above.
 */
export function PaletteDialog({ open, onOpenChange, title, description, children }) {
  // Closing gives focus back to what opened it (the Search button, or the
  // field that had focus when Ctrl K was pressed).
  const returnFocus = useReturnFocus();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-overlay="command"
          {...returnFocus}
          className="fixed left-1/2 top-[15vh] z-50 w-full max-w-[640px] -translate-x-1/2 overflow-hidden border border-border bg-popover p-0 text-popover-foreground shadow-float"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>
          <Command filter={paletteFilter} className="[&_[cmdk-list]]:max-h-[min(400px,60vh)]">{children}</Command>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

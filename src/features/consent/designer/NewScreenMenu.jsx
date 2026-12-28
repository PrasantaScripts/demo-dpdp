import React from 'react';
import { ChevronDown, Copy, FilePlus2, LayoutTemplate } from 'lucide-react';
import { Button } from '../../../components/primitives/button.jsx';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger
} from '../../../components/primitives/dropdown-menu.jsx';
import { STARTING_POINTS } from './startingPoints.js';

/**
 * "New consent screen" (D-08): a starting point (name, widget type and
 * languages only), a copy of an existing screen, or a blank screen. Nothing
 * is sent until the new screen is saved.
 */
export function NewScreenMenu({ screens, onCreate, onDuplicate }) {
  const saved = screens.filter((record) => !record.unsaved);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button">
          New consent screen
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Start from</DropdownMenuLabel>
        {STARTING_POINTS.map((point) => (
          <DropdownMenuItem key={point.id} className="items-start px-2"
            onSelect={() => onCreate({ name: point.name, widgets: point.widgets, languages: point.languages })}>
            <LayoutTemplate aria-hidden="true" className="mt-0.5" />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm text-foreground">{point.title}</span>
              <span className="text-xs text-muted-foreground">{point.description}</span>
            </span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {saved.length > 0 ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="px-2">
              <Copy aria-hidden="true" />
              Duplicate a screen
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
              {saved.map((record) => (
                <DropdownMenuItem key={record.rowKey} className="px-2" onSelect={() => onDuplicate(record)}>
                  <span className="min-w-0 flex-1 truncate">{record.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{record.rowId}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : (
          <DropdownMenuItem disabled className="px-2">
            <Copy aria-hidden="true" />
            Duplicate a screen
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="px-2" onSelect={() => onCreate({})}>
          <FilePlus2 aria-hidden="true" />
          Blank screen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

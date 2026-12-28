import React from 'react';
import { ChevronDown, ChevronUp, Columns3, RotateCcw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/primitives/popover.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Checkbox } from '@/components/primitives/checkbox.jsx';

function MoveButton({ label, disabled, onClick, children }) {
  return (
    <Button variant="ghost" size="icon-sm" className="size-7" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

/**
 * Show / hide and reorder columns (move up / move down, so it works from the
 * keyboard without drag and drop), pin the first column, reset. Remembered
 * per table and user.
 * @param {{
 *   columns: { id: string, label: string, visible: boolean, canHide: boolean }[],  in display order
 *   onToggleVisibility: (columnId: string, visible: boolean) => void,
 *   onMove: (columnId: string, direction: -1 | 1) => void,
 *   pinFirstColumn: boolean, onPinFirstColumnChange: (pinned: boolean) => void,
 *   onReset: () => void
 * }} props
 */
export function ColumnsMenu({ columns, onToggleVisibility, onMove, pinFirstColumn, onPinFirstColumnChange, onReset }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Columns3 aria-hidden="true" />
          Columns
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-1">
        <p className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">Columns</p>
        <ul aria-label="Columns" className="max-h-80 overflow-y-auto">
          {columns.map((column, index) => (
            <li key={column.id} className="flex min-h-8 items-center gap-2 pl-2 pr-1">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={column.visible}
                  disabled={!column.canHide}
                  onCheckedChange={(checked) => onToggleVisibility(column.id, checked === true)}
                  aria-label={`Show ${column.label}`}
                />
                <span className="truncate">{column.label}</span>
              </label>
              <MoveButton label={`Move ${column.label} up`} disabled={index === 0} onClick={() => onMove(column.id, -1)}>
                <ChevronUp aria-hidden="true" />
              </MoveButton>
              <MoveButton label={`Move ${column.label} down`} disabled={index === columns.length - 1} onClick={() => onMove(column.id, 1)}>
                <ChevronDown aria-hidden="true" />
              </MoveButton>
            </li>
          ))}
        </ul>
        <div className="my-1 h-px bg-border" />
        <label className="flex min-h-8 cursor-pointer items-center gap-2 px-2 text-sm">
          <Checkbox checked={pinFirstColumn} onCheckedChange={(checked) => onPinFirstColumnChange(checked === true)} aria-label="Pin first column" />
          Pin first column
        </label>
        <Button variant="ghost" size="sm" className="w-full justify-start px-2" onClick={onReset}>
          <RotateCcw aria-hidden="true" />
          Reset columns
        </Button>
      </PopoverContent>
    </Popover>
  );
}

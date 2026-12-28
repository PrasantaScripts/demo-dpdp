import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { cn } from '@/lib/utils';
import { getColumnId } from '@/lib/tableUrlState.js';
import { getColumnLabel } from './filterFns.js';
import { Highlight, useTableSearch } from './highlight.jsx';
import { RowActionsMenu } from './RowActionsMenu.jsx';

export const SELECT_COLUMN_ID = '__select';
export const ACTIONS_COLUMN_ID = '__actions';

function formatCellValue(value) {
  if (value === null || value === undefined || value === '') return null;
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : null;
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value instanceof Date) return value.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return String(value);
}

/**
 * The cell used when a column gives no `cell`: the value as text (lists
 * joined, numbers in Indian grouping), with search matches marked when the
 * column is searched, and a muted dash when empty.
 */
function DefaultCell({ getValue, column }) {
  const { searchColumnIds } = useTableSearch();
  const text = formatCellValue(getValue());
  if (text === null) return <span className="text-muted-foreground" aria-label="None">—</span>;
  if (searchColumnIds.has(column.id)) return <Highlight text={text} />;
  return text;
}

/**
 * Fills in what the kit needs on each column: a stable id, sorting and
 * hiding from `meta.sortable` / `meta.hideable`, the default cell, and a
 * header that is the column's label.
 */
export function prepareColumns(userColumns) {
  const prepared = [];
  for (const column of userColumns) {
    const meta = column.meta || {};
    prepared.push({
      ...column,
      id: getColumnId(column),
      header: column.header ?? getColumnLabel(column),
      cell: column.cell ?? DefaultCell,
      enableSorting: column.enableSorting ?? meta.sortable !== false,
      enableHiding: column.enableHiding ?? meta.hideable !== false,
      sortUndefined: column.sortUndefined ?? 'last',
      meta: { ...meta, label: getColumnLabel(column) }
    });
  }
  return prepared;
}

function SelectAllHeader({ table }) {
  const allSelected = table.getIsAllRowsSelected();
  const someSelected = table.getIsSomeRowsSelected();
  return (
    <Checkbox
      aria-label="Select all rows"
      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
      onCheckedChange={(checked) => table.toggleAllRowsSelected(checked === true)}
    />
  );
}

function SelectRowCell({ row }) {
  return (
    <Checkbox
      aria-label={`Select row ${row.id}`}
      checked={row.getIsSelected()}
      onCheckedChange={(checked) => row.toggleSelected(checked === true)}
    />
  );
}

/** The leading checkbox column, present only when the table has bulk actions. */
export const selectColumn = {
  id: SELECT_COLUMN_ID,
  header: SelectAllHeader,
  cell: SelectRowCell,
  size: 40,
  minSize: 40,
  maxSize: 40,
  enableSorting: false,
  enableHiding: false,
  enableResizing: false,
  meta: { label: 'Select', kit: true }
};

function ActionsCell({ row, table }) {
  const { rowActions, getRecordLink, showChevron } = table.options.meta;
  return (
    <div className="flex items-center justify-end gap-0.5">
      <RowActionsMenu
        rowId={row.id}
        actions={rowActions ? rowActions(row.original) : []}
        recordLink={getRecordLink(row.id)}
      />
      {showChevron && <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground')} aria-hidden="true" />}
    </div>
  );
}

/** The trailing column: the row actions menu and the "opens" chevron. */
export const actionsColumn = {
  id: ACTIONS_COLUMN_ID,
  header: () => <span className="sr-only">Actions</span>,
  cell: ActionsCell,
  size: 64,
  minSize: 64,
  maxSize: 64,
  enableSorting: false,
  enableHiding: false,
  enableResizing: false,
  meta: { label: 'Actions', kit: true, align: 'right' }
};

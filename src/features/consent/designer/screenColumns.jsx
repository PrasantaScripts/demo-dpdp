import React from 'react';
import { StatusBadge } from '../../../components/display/StatusBadge.jsx';
import { Highlight } from '../../../components/data-table/index.js';
import { SCHEDULED_LANGUAGES } from '../../../fixtures/languages.js';
import { ROW_STATUS_TEXT, WIDGET_LABELS, WIDGET_SHORT, rowSummary } from './screenModel.js';

// The consent screens table (docs/SCREEN_SPECS.md §1, §5): one row per screen,
// a group of widget types shown once. Search covers the name and the SCR ids.

/**
 * One table record per row, built from the designer's working copies.
 * `members`: the screens the row stands for (listRows in screenModel.js).
 */
export function screenRecord(screen, members, appName) {
  const summary = rowSummary(screen);
  // Each widget type with its own screen id ('' until saved).
  const widgets = screen.widgets
    ? screen.widgets.map((type) => ({ type, id: '' }))
    : members.map((member) => ({ type: member.widget, id: member.server_id ? member.id : '' }));
  const savedIds = widgets.map((widget) => widget.id).filter(Boolean);
  return {
    rowId: screen.id,
    rowKey: screen.rowKey,
    screen,
    members,
    name: screen.name,
    unsaved: !screen.server_id,
    changed: !!screen.edited && !!screen.server_id,
    widgets,
    widgetTypes: widgets.map((widget) => widget.type),
    screenIds: savedIds.join(' '),
    status: screen.status || 'draft',
    statusText: ROW_STATUS_TEXT[screen.status] || screen.status,
    version: screen.version || 0,
    purposeCount: summary.purposeCount,
    countsLine: summary.line,
    languages: summary.offeredCodes,
    languageCodes: summary.languageCodes,
    languageNames: summary.languageNames,
    application: appName,
    updated: screen.server_id ? screen.updated : ''
  };
}

function NameCell({ row }) {
  const record = row.original;
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-medium text-foreground" title={record.name}><Highlight text={record.name} /></span>
      {record.changed && <span className="text-xs text-warning">Unsaved changes</span>}
    </span>
  );
}

function WidgetsCell({ row }) {
  const record = row.original;
  return (
    <span className="flex flex-wrap items-center gap-1" data-row-types="">
      {record.widgets.map(({ type, id }) => (
        <span key={type} data-row-type={type} data-row-id={id}
          className="inline-flex h-6 items-center gap-1 whitespace-nowrap border border-border px-1.5 text-xs text-muted-foreground">
          {WIDGET_SHORT[type] || type}
          {id && <span className="font-mono text-xs text-foreground"><Highlight text={id} /></span>}
        </span>
      ))}
      {record.widgets.every((widget) => !widget.id) && (
        <span className="font-mono text-xs text-muted-foreground">not saved</span>
      )}
    </span>
  );
}

function StatusCell({ row }) {
  const record = row.original;
  return (
    <span data-row-state="">
      <StatusBadge status={record.status}
        label={<>{record.statusText}{record.version > 0 && <span className="ml-1 tabular-nums" data-version="">v{record.version}</span>}</>} />
    </span>
  );
}

const STATUS_OPTIONS = Object.entries(ROW_STATUS_TEXT)
  .filter(([status]) => status !== 'archived')
  .map(([value, label]) => ({ value, label }));

const LANGUAGE_OPTIONS = SCHEDULED_LANGUAGES.map((language) => ({ value: language.code, label: language.name }));

export const SCREEN_COLUMNS = [
  {
    accessorKey: 'name', header: 'Screen', size: 220,
    meta: { hideable: false },
    cell: NameCell
  },
  {
    id: 'widgets', accessorFn: (record) => record.widgetTypes, header: 'Widget types and SDK IDs', size: 240,
    meta: {
      label: 'Widget type', sortable: false,
      filter: { type: 'multi', options: WIDGET_LABELS.map((label) => ({ value: label, label })) }
    },
    cell: WidgetsCell
  },
  {
    accessorKey: 'status', header: 'Status', size: 150,
    meta: { filter: { type: 'multi', options: STATUS_OPTIONS } },
    cell: StatusCell
  },
  {
    accessorKey: 'purposeCount', header: 'Purposes · PII', size: 130,
    meta: { searchable: false },
    cell: ({ row }) => <span className="tabular-nums" data-row-counts="">{row.original.countsLine}</span>
  },
  {
    id: 'languages', accessorFn: (record) => record.languages, header: 'Languages', size: 100,
    meta: { searchable: false, sortable: false, filter: { type: 'multi', options: LANGUAGE_OPTIONS } },
    cell: ({ row }) => (
      <span className="font-mono text-xs" title={row.original.languageNames} data-row-languages="">{row.original.languageCodes}</span>
    )
  },
  {
    accessorKey: 'application', header: 'Application', size: 140,
    meta: { searchable: false, filter: { type: 'single' } },
    cell: ({ row }) => <span className="truncate" data-row-app="">{row.original.application}</span>
  },
  {
    accessorKey: 'updated', header: 'Updated', size: 110,
    meta: { searchable: false, defaultHidden: true, filter: { type: 'date' } },
    cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.updated || '—'}</span>
  },
  // Hidden: lets the search box find a screen by any of its SCR ids.
  { accessorKey: 'screenIds', header: 'Screen IDs', meta: { defaultHidden: true, sortable: false } }
];

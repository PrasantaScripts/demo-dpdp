import React from 'react';
import { Highlight } from '@/components/data-table';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { TRIAGE_STATUSES, triageLabel } from './triage.js';

// Column ids double as the URL filter keys (?f.severity=in:high), so the
// Monitor screen can link here already filtered (SCREEN_SPECS §1).

const SEVERITY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

/** Truncated cell text with the full text in a native tooltip. */
function TruncatedText({ text, className }) {
  return (
    <span className={className} title={text}>
      <Highlight text={text} />
    </span>
  );
}

// The primary (first) clause, which the list groups by, and how many more;
// the full list is in the tooltip and the detail.
function ClausesCell({ labels }) {
  if (labels.length === 0) return <span className="text-muted-foreground">—</span>;
  const shown = labels[0];
  const hiddenCount = labels.length - 1;
  return (
    <span className="font-mono text-xs" title={labels.join(' · ')}>
      <Highlight text={shown} />
      {hiddenCount > 0 && <span className="text-muted-foreground"> +{hiddenCount}</span>}
    </span>
  );
}

function PiiCountCell({ labels }) {
  if (labels.length === 0) return <span className="tabular-nums text-muted-foreground">0</span>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Focusable so keyboard users can read the list too. */}
        <span tabIndex={0} className="tabular-nums underline decoration-border decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {labels.length}
        </span>
      </TooltipTrigger>
      <TooltipContent>{labels.join(', ')}</TooltipContent>
    </Tooltip>
  );
}

// Triage sorts in its working order: open first, dismissed last.
const TRIAGE_ORDER = TRIAGE_STATUSES.map((status) => status.value);
function sortByTriageOrder(leftRow, rightRow) {
  return TRIAGE_ORDER.indexOf(leftRow.original.triageStatus) - TRIAGE_ORDER.indexOf(rightRow.original.triageStatus);
}

function sortBySeverityRank(leftRow, rightRow) {
  return leftRow.original.severityRank - rightRow.original.severityRank;
}

// Review R-03 (owner, 2026-11-28/29): the columns shown by default fit the
// default 64/36 split at 1440 with the facets hidden: ID, Severity, Title,
// Clauses, Detected and Triage. Status, Application, Issue type and PII start
// hidden; the Columns menu shows them, and their filters work either way.
const BASE_COLUMNS = [
  {
    id: 'id',
    accessorKey: 'id',
    header: 'ID',
    size: 116,
    meta: { mono: true, hideable: false },
    cell: ({ getValue }) => <Highlight text={getValue()} />
  },
  {
    id: 'severity',
    accessorKey: 'severity',
    header: 'Severity',
    size: 96,
    sortingFn: sortBySeverityRank,
    meta: { searchable: false, filter: { type: 'multi', options: SEVERITY_OPTIONS } },
    cell: ({ getValue }) => <SeverityBadge severity={getValue()} />
  },
  {
    id: 'title',
    accessorKey: 'shortTitle',
    header: 'Title',
    size: 140,
    meta: { hideable: false },
    cell: ({ getValue }) => <TruncatedText text={getValue()} />
  },
  {
    id: 'clause',
    accessorFn: (row) => row.clauseLabels,
    header: 'Clauses',
    size: 96,
    enableSorting: false,
    meta: { label: 'Clause', filter: { type: 'multi' } },
    cell: ({ row }) => <ClausesCell labels={row.original.clauseLabels} />
  },
  {
    id: 'detected',
    accessorKey: 'detectedOn',
    header: 'Detected',
    size: 104,
    meta: { searchable: false, filter: { type: 'date' } },
    cell: ({ getValue }) => <RelativeTime value={getValue()} />
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: 'Status',
    size: 132,
    // The analysis status line also heads the detail; Triage is the status the
    // DPO acts on, so this one starts hidden to keep the list in view at 1440.
    meta: { defaultHidden: true, filter: { type: 'multi' } },
    cell: ({ getValue }) => <TruncatedText text={getValue()} className="text-muted-foreground" />
  },
  {
    // The DPO's triage (owner decision Q7): open, acknowledged, resolved or dismissed.
    id: 'triage',
    accessorKey: 'triageStatus',
    header: 'Triage',
    size: 112,
    sortingFn: sortByTriageOrder,
    meta: { searchable: false, filter: { type: 'multi', options: TRIAGE_STATUSES } },
    cell: ({ getValue }) => <StatusBadge status={getValue()} label={triageLabel(getValue())} />
  },
  {
    id: 'application',
    accessorKey: 'application',
    header: 'Application',
    size: 140,
    meta: { defaultHidden: true, filter: { type: 'multi' } }
  },
  {
    id: 'issue',
    accessorKey: 'issue',
    header: 'Issue type',
    size: 120,
    meta: { defaultHidden: true, filter: { type: 'multi' } }
  },
  {
    id: 'pii',
    accessorFn: (row) => row.piiTypes.length,
    header: 'PII',
    size: 72,
    meta: {
      label: 'PII type',
      align: 'right',
      defaultHidden: true,
      // Filters and search look at the PII types; the cell and sorting use the count.
      filterValue: (row) => row.piiTypes,
      filter: { type: 'multi' }
    },
    cell: ({ row }) => <PiiCountCell labels={row.original.piiLabels} />
  }
];

// Columns whose filter options come from the data. Clause refs, application
// names and status lines are shown exactly as written; PII types get readable labels.
const OPTION_LABELS = {
  application: (value) => value,
  issue: (value) => value,
  clause: (value) => value,
  status: (value) => value,
  pii: (value) => formatIdentifierLabel(value)
};

function filterValuesOf(column, row) {
  if (column.meta.filterValue) return column.meta.filterValue(row);
  if (column.accessorFn) return column.accessorFn(row);
  return row[column.accessorKey];
}

/**
 * The incident columns with filter options taken from `rows`, so the facets,
 * the "Add filter" menu and the chips all show the same labels.
 * Memoise the result: the table needs a stable array.
 */
export function buildIncidentColumns(rows) {
  const columns = [];
  for (const column of BASE_COLUMNS) {
    const labelFor = OPTION_LABELS[column.id];
    if (!labelFor) {
      columns.push(column);
      continue;
    }
    const values = new Set();
    for (const row of rows) {
      const value = filterValuesOf(column, row);
      const list = Array.isArray(value) ? value : [value];
      for (const item of list) {
        if (item !== null && item !== undefined && String(item).trim() !== '') values.add(String(item));
      }
    }
    const sortedValues = [...values].sort((left, right) => left.localeCompare(right));
    const options = sortedValues.map((value) => ({ value, label: labelFor(value) }));
    columns.push({ ...column, meta: { ...column.meta, filter: { ...column.meta.filter, options } } });
  }
  return columns;
}

/** What the search box matches (SCREEN_SPECS §1): IDs, titles, places, PII, clauses, lineages. */
export const INCIDENT_SEARCH_FIELDS = [
  'id', 'ref', 'incident.violation_ref', 'title', 'incident.title', 'application', 'issue', 'status',
  'clauseLabels', 'clausesRaw', 'piiTypes', 'dataStores', 'lineageIds'
];

import React from 'react';
import { Globe, House, Link2, TriangleAlert } from 'lucide-react';
import { Highlight } from '@/components/data-table';
import { Badge } from '@/components/primitives/badge.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/primitives/tooltip.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';

// The RoPA register columns (SCREEN_SPECS §9). Column ids are the URL filter keys.

export const NOTICE_GAP_HINT = 'No notice is linked to the consent this activity relies on, so principals were not told about it (S.5).';
export const STORES_GAP_HINT = 'The lineage graph found no data store for this activity.';

/**
 * A warning badge whose tooltip explains the gap; focusable so keyboard users
 * can read it. `plain` drops the tooltip (the hint is still read out) where
 * the hint is shown as text beside the badge.
 */
function GapBadge({ label, hint, plain = false }) {
  if (plain) {
    return (
      <Badge variant="warning">
        <TriangleAlert className="size-3" aria-hidden="true" />
        <span>{label}</span>
        <span className="sr-only">: {hint}</span>
      </Badge>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="warning" tabIndex={0} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <TriangleAlert className="size-3" aria-hidden="true" />
          <span>{label}</span>
          <span className="sr-only">: {hint}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}

export const TRANSFER_CHECK_HINT = 'This activity shares data with outside processors, but the lineage graph does not record where they are. Confirm whether the data leaves India (S.16).';

export const TRANSFER_OPTIONS = [
  { value: 'cross-border', label: 'Cross-border' },
  { value: 'domestic', label: 'Domestic' },
  { value: 'verification-needed', label: 'Verification needed' }
];

export function TransferBadge({ transfer, plain = false }) {
  if (transfer === 'cross-border') {
    return <Badge variant="outline"><Globe className="size-3" aria-hidden="true" />Cross-border</Badge>;
  }
  if (transfer === 'verification-needed') {
    return <GapBadge label="Verification needed" hint={TRANSFER_CHECK_HINT} plain={plain} />;
  }
  return <Badge variant="neutral"><House className="size-3" aria-hidden="true" />Domestic</Badge>;
}

export function NoticeBadge({ noticeGap, plain = false }) {
  if (noticeGap) return <GapBadge label="Missing" hint={NOTICE_GAP_HINT} plain={plain} />;
  return <Badge variant="success"><Link2 className="size-3" aria-hidden="true" />Linked</Badge>;
}

export function StoresCell({ row, plain = false }) {
  if (row.storesMissing) return <GapBadge label="Missing" hint={STORES_GAP_HINT} plain={plain} />;
  return <span className="font-mono text-xs" title={row.storesText}><Highlight text={row.storesText} /></span>;
}

function distinctOptions(rows, readValues, labelFor = (value) => value) {
  const values = new Set();
  for (const row of rows) {
    for (const value of readValues(row)) if (value) values.add(value);
  }
  return [...values].sort((left, right) => left.localeCompare(right)).map((value) => ({ value, label: labelFor(value) }));
}

/** Columns with filter options from the data. Memoise the result. */
export function buildRopaColumns(rows) {
  // The two compliance signals (notice, transfers) come straight after the activity.
  return [
    { id: 'record', accessorKey: 'id', header: 'Record', size: 104, meta: { mono: true, hideable: false }, cell: ({ getValue }) => <Highlight text={getValue()} /> },
    {
      id: 'activity',
      accessorKey: 'activity',
      header: 'Activity',
      size: 240,
      meta: { hideable: false },
      cell: ({ row }) => (
        <span className="font-medium" title={row.original.activity}><Highlight text={row.original.activityLabel} /></span>
      )
    },
    {
      id: 'notice',
      accessorKey: 'noticeGap',
      header: 'Notice',
      size: 112,
      meta: { label: 'Notice gap', searchable: false, filter: { type: 'boolean', trueLabel: 'Notice gap', falseLabel: 'Linked' } },
      cell: ({ getValue }) => <NoticeBadge noticeGap={getValue()} />
    },
    {
      id: 'transfers',
      accessorKey: 'transfer',
      header: 'Transfers',
      size: 168,
      meta: { label: 'Transfers', searchable: false, filter: { type: 'single', options: TRANSFER_OPTIONS } },
      cell: ({ getValue }) => <TransferBadge transfer={getValue()} />
    },
    {
      id: 'pii',
      accessorFn: (row) => row.pii.length,
      header: 'PII',
      size: 72,
      meta: {
        label: 'PII category',
        align: 'right',
        filterValue: (row) => row.pii,
        filter: { type: 'multi', options: distinctOptions(rows, (row) => row.pii, formatIdentifierLabel) }
      },
      cell: ({ row }) => <span className="tabular-nums" title={row.original.pii.map(formatIdentifierLabel).join(', ')}>{row.original.pii.length}</span>
    },
    { id: 'stores', accessorKey: 'storesText', header: 'Data stores', size: 200, cell: ({ row }) => <StoresCell row={row.original} /> },
    {
      id: 'legalBasis',
      accessorKey: 'legalBasis',
      header: 'Legal basis',
      size: 220,
      meta: { searchable: false, filter: { type: 'multi', options: distinctOptions(rows, (row) => [row.legalBasis]) } },
      cell: ({ getValue }) => <span className="text-muted-foreground" title={getValue()}>{getValue() || '—'}</span>
    },
    {
      id: 'application',
      accessorKey: 'application',
      header: 'Application',
      size: 130,
      meta: { searchable: false, defaultHidden: true, filter: { type: 'multi', options: distinctOptions(rows, (row) => [row.application]) } }
    },
    {
      id: 'children',
      accessorKey: 'children',
      header: "Children's data",
      size: 130,
      meta: { searchable: false, defaultHidden: true, filter: { type: 'multi', options: distinctOptions(rows, (row) => [row.children]) } }
    }
  ];
}

/** Search (SCREEN_SPECS §1): activity, PII or data store. */
export const ROPA_SEARCH_FIELDS = ['activity', 'activityLabel', 'stores', 'pii', 'record'];

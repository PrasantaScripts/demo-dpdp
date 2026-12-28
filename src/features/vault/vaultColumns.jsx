import React from 'react';
import { Highlight } from '@/components/data-table';
import { TagList } from '@/components/display/TagList.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { formatNumber, formatPercent } from '@/lib/formatNumber.js';

// The two registers of the Consent vault page (docs/SCREEN_SPECS.md §16):
// purposes, and PII types. Column ids are the URL sort and filter keys.

function Count({ value }) {
  return <span className="tabular-nums">{formatNumber(value)}</span>;
}

/** A thin bar under a count: its share of the largest row, as the Monitor card draws it. */
function CountWithBar({ value, largest }) {
  const width = largest > 0 ? (value / largest) * 100 : 0;
  return (
    <span className="flex min-w-0 flex-col items-end gap-1">
      <Count value={value} />
      <span aria-hidden="true" className="block h-1 w-full bg-muted">
        <span className="ml-auto block h-full bg-chart-1" style={{ width: `${width}%` }} />
      </span>
    </span>
  );
}

function largestAccepted(rows) {
  let largest = 0;
  for (const row of rows) largest = Math.max(largest, row.accepted);
  return largest;
}

/** Purpose columns. Memoise the result: the bars are scaled to these rows. */
export function buildPurposeColumns(rows) {
  const largest = largestAccepted(rows);
  return [
    {
      id: 'purpose',
      accessorKey: 'title',
      header: 'Purpose',
      size: 240,
      meta: { hideable: false },
      cell: ({ row }) => (
        <span className="truncate font-medium" title={row.original.title}><Highlight text={row.original.title} /></span>
      )
    },
    {
      id: 'accepted',
      accessorKey: 'accepted',
      header: 'Accepted',
      size: 120,
      meta: { align: 'right', searchable: false },
      cell: ({ getValue }) => <CountWithBar value={getValue()} largest={largest} />
    },
    {
      id: 'withdrawn',
      accessorKey: 'withdrawn',
      header: 'Withdrawn',
      size: 110,
      meta: { align: 'right', searchable: false },
      cell: ({ getValue }) => <Count value={getValue()} />
    },
    {
      id: 'rate',
      accessorFn: (row) => row.withdrawalRate ?? -1,
      header: 'Withdrawal rate',
      size: 130,
      meta: { align: 'right', searchable: false },
      cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatPercent(row.original.withdrawalRate)}</span>
    },
    {
      id: 'pii',
      accessorKey: 'piiCount',
      header: 'PII types',
      size: 220,
      meta: { searchable: false },
      cell: ({ row }) => <TagList items={row.original.piiTypes} max={2} />
    },
    {
      id: 'key',
      accessorKey: 'purposeKey',
      header: 'Key',
      size: 180,
      meta: { mono: true },
      cell: ({ getValue }) => <Highlight text={getValue()} />
    }
  ];
}

/** Search: the purpose's title and its key. */
export const PURPOSE_SEARCH_FIELDS = ['purpose', 'key'];

/** PII type columns. Memoise the result. */
export function buildPiiColumns(rows) {
  const largest = largestAccepted(rows);
  return [
    {
      id: 'piiType',
      // The readable label, so a search for "aadhaar number" finds AadhaarNumber.
      accessorFn: (row) => formatIdentifierLabel(row.piiType),
      header: 'PII type',
      size: 220,
      meta: { hideable: false },
      cell: ({ row, getValue }) => (
        <span className="truncate font-medium" title={row.original.piiType}><Highlight text={getValue()} /></span>
      )
    },
    {
      id: 'category',
      accessorKey: 'category',
      header: 'Category',
      size: 150,
      cell: ({ getValue }) => (getValue() ? <Highlight text={getValue()} /> : <span className="text-muted-foreground">—</span>)
    },
    {
      id: 'accepted',
      accessorKey: 'accepted',
      header: 'Consents',
      size: 120,
      meta: { align: 'right', searchable: false },
      cell: ({ getValue }) => <CountWithBar value={getValue()} largest={largest} />
    },
    {
      id: 'collectedBy',
      accessorFn: (row) => row.collectedBy.join(', '),
      header: 'Collected by',
      size: 260,
      cell: ({ row }) => <TagList items={row.original.collectedBy} max={2} format={(title) => title} />
    }
  ];
}

/** Search: the PII type, its category and the purposes collecting it. */
export const PII_SEARCH_FIELDS = ['piiType', 'category', 'collectedBy'];

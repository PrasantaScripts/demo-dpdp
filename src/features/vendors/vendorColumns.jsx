import React from 'react';
import { Globe } from 'lucide-react';
import { Highlight } from '@/components/data-table';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { Badge } from '@/components/primitives/badge.jsx';

// The vendor register columns (SCREEN_SPECS §6). Column ids are the URL filter keys.

/** Marks a vendor record added by hand: the lineage graph does not see it. */
export function ManualVendorBadge() {
  return <Badge variant="outline" className="shrink-0">Added by hand</Badge>;
}

export function CrossBorderBadge() {
  return (
    <Badge variant="outline"><Globe className="size-3" aria-hidden="true" />Cross-border</Badge>
  );
}

function distinctOptions(rows, key) {
  const values = new Set();
  for (const row of rows) if (row[key]) values.add(row[key]);
  return [...values].sort((left, right) => left.localeCompare(right)).map((value) => ({ value, label: value }));
}

/** Columns with filter options from the data. Memoise the result. */
export function buildVendorColumns(rows) {
  return [
    {
      id: 'vendor',
      accessorKey: 'name',
      header: 'Vendor',
      size: 200,
      meta: { hideable: false },
      cell: ({ row }) => (
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium" title={row.original.name}><Highlight text={row.original.name} /></span>
          {row.original.source === 'manual' && <ManualVendorBadge />}
        </span>
      )
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Contract',
      size: 120,
      meta: { label: 'Contract status', searchable: false, filter: { type: 'multi', options: distinctOptions(rows, 'status') } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'clauses',
      accessorFn: (row) => row.checklist.inPlace,
      header: 'In place',
      size: 128,
      meta: { label: 'Clauses in place', align: 'right', searchable: false },
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.checklist.inPlace} of {row.original.checklist.total}</span>
      )
    },
    { id: 'category', accessorKey: 'category', header: 'Category', size: 150, cell: ({ getValue }) => <Highlight text={getValue() || '—'} /> },
    {
      id: 'region',
      accessorKey: 'country',
      header: 'Region',
      size: 150,
      cell: ({ getValue }) => (getValue() ? <Highlight text={getValue()} /> : <span className="text-muted-foreground">—</span>)
    },
    {
      id: 'crossBorder',
      accessorKey: 'crossBorder',
      header: 'Transfer',
      size: 130,
      meta: { label: 'Cross-border', searchable: false, filter: { type: 'boolean', trueLabel: 'Cross-border', falseLabel: 'Not cross-border' } },
      cell: ({ getValue }) => (getValue() ? <CrossBorderBadge /> : <span className="text-muted-foreground">Domestic</span>)
    },
    { id: 'pii', accessorKey: 'piiCount', header: 'PII received', size: 104, meta: { align: 'right', searchable: false } },
    {
      id: 'expires',
      accessorKey: 'expiresOn',
      header: 'Contract dates',
      size: 200,
      meta: { label: 'Contract expiry', searchable: false, filter: { type: 'date' } },
      cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.dates || '—'}</span>
    },
    {
      id: 'application',
      accessorKey: 'application',
      header: 'Application',
      size: 130,
      meta: { filter: { type: 'multi', options: distinctOptions(rows, 'application') } }
    },
    { id: 'id', accessorKey: 'id', header: 'ID', size: 96, meta: { mono: true }, cell: ({ getValue }) => <Highlight text={getValue()} /> }
  ];
}

/** Search (SCREEN_SPECS §1): vendor, category, region; IDs too. */
export const VENDOR_SEARCH_FIELDS = ['vendor', 'category', 'region', 'id'];

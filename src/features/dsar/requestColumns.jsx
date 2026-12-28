import React from 'react';
import { Globe, Mail, MessageSquare, Mic, Smartphone } from 'lucide-react';
import { Highlight } from '@/components/data-table';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { ScriptText } from '@/components/display/ScriptText.jsx';
import { cn } from '@/lib/utils.js';

// The DSAR queue columns (SCREEN_SPECS §4). Column ids are the URL filter keys.

const DUE_TONE_CLASS = { critical: 'text-critical', warning: 'text-warning', neutral: 'text-muted-foreground' };
const DUE_MARKER_CLASS = { critical: 'bg-critical', warning: 'bg-warning' };

/** The principal's name in their own script, marked with its language for fonts and screen readers. */
export function PrincipalName({ row, className }) {
  return (
    <span lang={row.languageCode} className={className}>
      <Highlight text={row.name} />
    </span>
  );
}

/** The icon for a channel, read from its label ("Voice line (IVR, हिन्दी)", "Web form", "Email"). */
export function channelIcon(row) {
  const text = row.channel.toLowerCase();
  if (row.hasAudio || /voice|ivr|phone|call/.test(text)) return Mic;
  if (/mail/.test(text)) return Mail;
  if (/app/.test(text)) return Smartphone;
  if (/web|form|portal/.test(text)) return Globe;
  return MessageSquare;
}

// Review R-03: the channel is an icon, so the column fits the default split.
// The full channel is the tooltip and, for screen readers, the cell's text.
function ChannelCell({ row }) {
  const Icon = channelIcon(row);
  return (
    <span className="inline-flex items-center" title={row.channel}>
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">
        {row.hasAudio && 'Audio request: '}
        {/* The channel can name a language in its own script: "In-app (हिन्दी)". */}
        <ScriptText text={row.channel} renderText={(part) => <Highlight text={part} />} />
      </span>
    </span>
  );
}

/** The due countdown: coloured with a square marker under 14 days, never by colour alone. */
export function DueText({ row }) {
  if (!row.due) return <span className="text-muted-foreground">—</span>;
  const markerClass = DUE_MARKER_CLASS[row.dueTone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 tabular-nums', DUE_TONE_CLASS[row.dueTone])}>
      {markerClass && <span aria-hidden="true" className={cn('size-2 shrink-0', markerClass)} />}
      {row.due}
    </span>
  );
}

function optionsFrom(values) {
  return values.map((value) => ({ value, label: value }));
}

/**
 * Columns with filter options taken from the requests, so the labels in the
 * filter menu and the chips match the cells. Memoise the result.
 */
export function buildRequestColumns(rows) {
  const distinct = { type: new Set(), application: new Set(), channel: new Set(), language: new Set(), status: new Set() };
  for (const row of rows) {
    for (const key of Object.keys(distinct)) {
      if (row[key]) distinct[key].add(row[key]);
    }
  }
  const sortedOptions = (key) => optionsFrom([...distinct[key]].sort((left, right) => left.localeCompare(right)));

  return [
    // Review R-03 (owner, 2026-11-28): who, what, how it came in, in which
    // language, when it is due and where it stands fit the default split.
    // Received, Application and Request ID start hidden (the Columns menu
    // shows them); their filters work either way.
    {
      id: 'principal',
      accessorKey: 'name',
      header: 'Principal',
      size: 140,
      meta: { hideable: false },
      cell: ({ row }) => <PrincipalName row={row.original} className="font-medium" />
    },
    { id: 'type', accessorKey: 'type', header: 'Type', size: 96, meta: { label: 'Request type', filter: { type: 'multi', options: sortedOptions('type') } } },
    {
      id: 'channel',
      accessorKey: 'channel',
      header: 'Channel',
      size: 96,
      meta: { filter: { type: 'multi', options: sortedOptions('channel') } },
      cell: ({ row }) => <ChannelCell row={row.original} />
    },
    {
      id: 'language',
      accessorKey: 'language',
      header: 'Language',
      size: 104,
      meta: { filter: { type: 'multi', options: sortedOptions('language') } },
      cell: ({ row }) => <span lang={row.original.languageCode}><Highlight text={row.original.language} /></span>
    },
    {
      id: 'due',
      accessorKey: 'daysLeft',
      header: 'Due',
      size: 108,
      meta: { searchable: false, label: 'Due in (days)', filter: { type: 'range' } },
      cell: ({ row }) => <DueText row={row.original} />
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      size: 116,
      meta: { searchable: false, filter: { type: 'multi', options: sortedOptions('status').map((option) => ({ ...option, label: option.label.replace(/_/g, ' ') })) } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'received',
      accessorKey: 'received',
      header: 'Received',
      size: 120,
      meta: { searchable: false, defaultHidden: true, filter: { type: 'date' } },
      cell: ({ getValue }) => <RelativeTime value={getValue()} />
    },
    { id: 'application', accessorKey: 'application', header: 'Application', size: 130, meta: { defaultHidden: true, filter: { type: 'multi', options: sortedOptions('application') } } },
    { id: 'id', accessorKey: 'id', header: 'Request ID', size: 136, meta: { mono: true, defaultHidden: true }, cell: ({ getValue }) => <Highlight text={getValue()} /> }
  ];
}

/** Search (SCREEN_SPECS §1): principal name in any script, request ID, channel, language. */
export const REQUEST_SEARCH_FIELDS = ['principal', 'id', 'channel', 'language', 'type'];

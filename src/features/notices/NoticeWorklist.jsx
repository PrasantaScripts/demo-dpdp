import React, { useMemo } from 'react';
import { Check, ListTree } from 'lucide-react';
import { DataTable, Highlight } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { Toggle } from '@/components/primitives/toggle.jsx';
import { SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';
import { STATE_BADGE, WORKLIST_VIEWS, langAttributeOf, nativeOf, piiCountText } from './noticeRows.js';

export const WORKLIST_TABLE_ID = 'notices.worklist';

// Group headers when "Group" is on (docs/SCREEN_SPECS.md §7): purposes with no
// notice first, then every notice.
const GROUP_NO_NOTICE = 'No notice exists';
const GROUP_HAS_NOTICE = 'Has a notice';
const groupOfRow = (row) => (row.kind === 'gap' ? GROUP_NO_NOTICE : GROUP_HAS_NOTICE);

function TitleCell({ row }) {
  const record = row.original;
  // Notices from the analysis graph carry no version number, and a
  // never-published draft is v0 — show neither.
  const version = record.notice?.version > 0 ? record.notice.version : null;
  return (
    <span className="flex min-w-0 items-baseline gap-2" title={record.rawKey || record.title}>
      <span data-notice-title="" className="truncate font-medium text-foreground"><Highlight text={record.title} /></span>
      {version && <span className="shrink-0 font-mono text-xs text-muted-foreground">v{version}</span>}
    </span>
  );
}

function StateCell({ row }) {
  const badge = STATE_BADGE[row.original.stateKey] || STATE_BADGE.published;
  return (
    <span data-testid="row-state">
      <StatusBadge status={badge.toneStatus} label={badge.label} />
    </span>
  );
}

function ChecksCell({ row }) {
  const record = row.original;
  // A purpose with no notice lacks the S.5(1) notice itself.
  if (record.kind === 'gap') return <span className="font-mono text-xs text-muted-foreground">S.5(1)</span>;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {record.sourceChanged && <StatusBadge status="needs rework" label="Source changed" />}
      {record.issues > 0 ? (
        <StatusBadge status="needs rework" label={`${record.issues} ${record.source === 'db' ? 'to fix' : 'issues'}`} />
      ) : (
        <span className="inline-flex items-center gap-1 text-xs text-success">
          <Check className="size-3.5" aria-hidden="true" />
          All checks pass
        </span>
      )}
    </span>
  );
}

// Two languages, then "…"; the tooltip names them all. Native names carry
// their `lang` so Devanagari and Bengali get the right font and line height.
function LanguagesCell({ row }) {
  const record = row.original;
  if (record.kind === 'gap') return <span className="text-muted-foreground" aria-label="None">—</span>;
  const nonEnglish = record.languages.filter((code) => code !== 'en');
  const codes = nonEnglish.length ? nonEnglish : ['en'];
  const shown = codes.slice(0, 2);
  const allNames = codes.map(nativeOf).join(', ');
  return (
    <span className="flex min-w-0 items-center gap-1" title={allNames}>
      {shown.map((code) => (
        <span key={code} data-language-tag="" lang={langAttributeOf(code)} className="inline-flex h-6 shrink-0 items-center border border-border px-1.5 text-xs text-foreground">
          {nativeOf(code)}
        </span>
      ))}
      {codes.length > 2 && <span data-language-tag="" className="text-xs text-muted-foreground">…</span>}
    </span>
  );
}

function CoversCell({ row }) {
  const record = row.original;
  // min-w-0 + truncate: a full-sentence retention (2026-11-18) is cut off with
  // "…" instead of widening the column.
  return (
    <span className="block min-w-0 truncate text-muted-foreground" title={record.retention || undefined}>
      {piiCountText(record.pii.length)}
      {record.kind === 'notice' && record.retention ? ` · retention: ${record.retention}` : ''}
    </span>
  );
}

const STATE_OPTIONS = WORKLIST_VIEWS.filter((view) => view.id !== 'all').map((view) => ({ value: view.id, label: view.label }));
const LANGUAGE_OPTIONS = SCHEDULED_LANGUAGES.map((language) => ({ value: language.code, label: language.name }));

const COLUMNS = [
  { id: 'title', accessorKey: 'title', header: 'Notice or purpose', size: 260, minSize: 180, meta: { hideable: false }, cell: TitleCell },
  {
    id: 'state', accessorFn: (record) => record.stateKey, header: 'State', size: 170,
    meta: { label: 'State', filter: { type: 'multi', options: STATE_OPTIONS }, searchable: false }, cell: StateCell
  },
  {
    id: 'checks', accessorFn: (record) => (record.kind === 'gap' ? null : record.issues), header: 'Checks', size: 200,
    meta: { searchable: false }, cell: ChecksCell
  },
  {
    id: 'languages', accessorFn: (record) => record.languages, header: 'Languages', size: 150,
    meta: { label: 'Language', filter: { type: 'multi', options: LANGUAGE_OPTIONS }, searchable: false, sortable: false }, cell: LanguagesCell
  },
  {
    id: 'pii', accessorFn: (record) => record.pii.length, header: 'Covers', size: 260,
    meta: { label: 'PII count', filter: { type: 'range' }, searchable: false }, cell: CoversCell
  },
  { id: 'reference', accessorFn: (record) => record.code || record.ropa || null, header: 'Reference', size: 110, meta: { mono: true } },
  { id: 'application', accessorKey: 'appName', header: 'Application', size: 140, meta: { searchable: false } }
];

// "Search by activity or notice name" (docs/SCREEN_SPECS.md §1), plus the
// raw activity identifier from the graph and the notice code or RoPA id.
const SEARCH_FIELDS = ['title', 'rawKey', 'key', 'reference'];

/**
 * The worklist: every purpose without a notice and every notice, with the
 * state views ("All", "Needs a notice", …) that have rows in them.
 */
function NoticeWorklistView({ rows, counts, selectedId, onSelect, grouped, onGroupedChange }) {
  // Only views with rows are shown (All always); an emptied view falls back to All.
  const views = useMemo(() => {
    const visible = [];
    for (const view of WORKLIST_VIEWS) {
      if (view.id === 'all') visible.push({ id: 'all', label: view.label, default: true, searchLabel: 'Search all notices' });
      else if (counts[view.id] > 0) visible.push({ id: view.id, label: view.label, filter: (record) => record.stateKey === view.id });
    }
    return visible;
  }, [counts]);

  return (
    <DataTable
      id={WORKLIST_TABLE_ID}
      // View labels stay on one line ("Pending approval"); when the pane is
      // narrower than the views, the views scroll sideways instead of clipping.
      className="[&_[role=radio]]:shrink-0 [&_[role=radio]]:whitespace-nowrap [&_[role=radiogroup]]:max-w-full [&_[role=radiogroup]]:overflow-x-auto"
      ariaLabel="Notice worklist"
      columns={COLUMNS}
      data={rows}
      views={views}
      searchFields={SEARCH_FIELDS}
      searchPlaceholder="Search activity or notice"
      selectedId={selectedId}
      onSelect={onSelect}
      groupBy={grouped ? groupOfRow : undefined}
      toolbarExtra={(
        <Toggle
          variant="outline"
          size="sm"
          pressed={grouped}
          onPressedChange={onGroupedChange}
          aria-label="Group by whether a notice exists"
          title="Group by whether a notice exists"
        >
          <ListTree aria-hidden="true" />
          Group
        </Toggle>
      )}
    />
  );
}

// Memoised (2026-12-08): the page re-renders on every key typed in the notice
// editor; with the same props this part has nothing new to draw, so it is skipped.
export const NoticeWorklist = React.memo(NoticeWorklistView);

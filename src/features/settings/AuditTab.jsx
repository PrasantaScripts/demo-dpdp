import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { dateFilterDays } from '@/components/data-table/filterFns.js';
import * as settingsApi from '@/api/settings.api.js';
import { CountNote, RowButton, TableFrame } from './settingsUi.jsx';

// Settings → Audit log: every change, who made it, and what it changed.
// The Action and Time filters are the table's own filter chips (review R-15),
// marked `server`: the server applies them, with the same `action`, `from`
// and `to` parameters as before (debounced 200 ms). The search box looks
// through the rows that came back, which the server caps at the latest 200.

const ACTIONS = [
  'organization.created', 'application.created',
  'user.invited', 'user.role_changed', 'user.disabled',
  'user.created', 'user.password_reset', 'user.profile_updated', 'user.password_changed',
  'role.created', 'role.updated', 'role.deleted', 'user.deleted',
  'api_key.created', 'api_key.rotated', 'api_key.revoked',
  'consent.granted', 'consent.withdrawn',
  'screen.published', 'notice.published', 'notice.body_generated', 'notice.generated', 'notice.original_restored',
  'dsar.created', 'dsar.status_changed',
  'vendor_doc.uploaded', 'vendor_doc.deleted',
  'webhook.endpoint_changed'
];

// The server takes one action at a time, so the filter is a single "is".
const ACTION_OPTIONS = ACTIONS.map((name) => ({ value: name, label: name }));

const FILTER_DEBOUNCE_MS = 200;

/** The request parameters for the table's server filters (column id → value). */
function auditParams(serverFilters) {
  const params = {};
  if (serverFilters.action) params.action = serverFilters.action;
  const { from, to } = dateFilterDays(serverFilters.time);
  if (from) params.from = from;
  if (to) params.to = to;
  return params;
}

/** "users 77c2e1": the collection, then the record's code or the end of its id. */
function targetText(entry) {
  return `${entry.target?.collection || ''} ${entry.target?.code || String(entry.target?.id || '').slice(-6)}`.trim();
}

/** The last 6 characters of the user id, or "system" for changes the server made. */
function actorText(entry) {
  return entry.actor?.user_id ? String(entry.actor.user_id).slice(-6) : 'system';
}

/** "26 Nov 2026, 03:45 pm" in the viewer's timezone. */
function formatTime(value) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function buildColumns({ onShowChanges }) {
  return [
    {
      id: 'time', accessorFn: (entry) => entry.timestamp, header: 'Time', size: 164,
      meta: { filter: { type: 'date', server: true } },
      cell: ({ row }) => <span className="tabular-nums">{formatTime(row.original.timestamp)}</span>
    },
    {
      id: 'actor', accessorFn: actorText, header: 'Actor', size: 84,
      cell: ({ getValue }) => (getValue() === 'system'
        ? <span className="text-muted-foreground">system</span>
        : <span className="font-mono text-xs">{getValue()}</span>)
    },
    { accessorKey: 'action', header: 'Action', size: 188, meta: { mono: true, filter: { type: 'single', server: true, options: ACTION_OPTIONS } } },
    { id: 'target', accessorFn: targetText, header: 'Target', size: 150, meta: { mono: true } },
    {
      id: 'changes', header: () => <span className="sr-only">Changes</span>, size: 86,
      meta: { label: 'Changes', sortable: false, searchable: false, hideable: false, align: 'right' },
      cell: ({ row }) => <RowButton onClick={() => onShowChanges(row.original)}>Changes</RowButton>
    }
  ];
}

/** Before or after, as formatted JSON. */
function JsonBlock({ label, value }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="text-sm font-medium text-foreground">{label}</div>
      <pre className="max-h-[50dvh] overflow-auto whitespace-pre-wrap break-words border border-border bg-muted p-3 font-mono text-xs text-foreground">
        {JSON.stringify(value, null, 2) || '—'}
      </pre>
    </div>
  );
}

export function AuditTab() {
  const [rows, setRows] = useState([]);
  // The table's server filters; null until the table has read them (from the URL).
  const [serverFilters, setServerFilters] = useState(null);
  const [openEntry, setOpenEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // The sheet keeps showing the last entry while it slides away after closing.
  const lastEntryRef = useRef(null);
  if (openEntry) lastEntryRef.current = openEntry;
  const shownEntry = openEntry || lastEntryRef.current;

  async function refresh() {
    try {
      setLoading(true);
      setLoadError('');
      setRows(await settingsApi.listAudit(auditParams(serverFilters)));
    } catch {
      setLoadError('Failed to load audit log');
    } finally {
      setLoading(false);
    }
  }
  const serverFiltersKey = JSON.stringify(serverFilters);
  useEffect(() => {
    if (serverFilters === null) return undefined;
    const timer = setTimeout(refresh, FILTER_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [serverFiltersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = useMemo(() => buildColumns({ onShowChanges: setOpenEntry }), []);
  const filtered = Object.keys(serverFilters || {}).length > 0;

  return (
    <SettingsSection
      title="Audit log"
      description={<>Every change, who made it, and what it changed.<CountNote>{`${rows.length} rows (latest 200)`}</CountNote></>}
    >
      <TableFrame>
        <DataTable
          id="settings.audit"
          ariaLabel="Audit log"
          columns={columns}
          data={rows}
          getRowId={(entry) => entry._id}
          loading={loading}
          error={loadError || null}
          onRetry={refresh}
          onSelect={setOpenEntry}
          emptyState={{
            title: filtered ? 'No entries match' : 'No entries yet',
            description: filtered ? 'Try another action or a wider date range.' : 'Changes appear here as people use the app.'
          }}
          scopeNote="Searching the latest 200 entries only"
          searchPlaceholder="Search loaded entries"
          searchFields={['action', 'target', 'actor']}
          onServerFiltersChange={setServerFilters}
        />
      </TableFrame>

      <Sheet open={Boolean(openEntry)} onOpenChange={(open) => { if (!open) setOpenEntry(null); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="font-mono text-base">{shownEntry?.action}</SheetTitle>
            <SheetDescription>{shownEntry ? formatTime(shownEntry.timestamp) : ''}</SheetDescription>
          </SheetHeader>
          {shownEntry && (
            <SheetBody className="flex flex-col gap-5">
              <KeyValueList items={[
                { label: 'Actor', value: actorText(shownEntry), mono: Boolean(shownEntry.actor?.user_id) },
                { label: 'Target', value: targetText(shownEntry), mono: true }
              ]} />
              <JsonBlock label="Before" value={shownEntry.before} />
              <JsonBlock label="After" value={shownEntry.after} />
            </SheetBody>
          )}
        </SheetContent>
      </Sheet>
    </SettingsSection>
  );
}

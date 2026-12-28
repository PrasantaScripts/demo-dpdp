import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { CheckCheck } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable, useBulkAction } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import * as settingsApi from '@/api/settings.api.js';
import { cn } from '@/lib/utils.js';
import { canResolveRetention } from '@/lib/roleAbilities.js';
import { CountNote, RowButton, TableFrame, TEXTAREA_CLASS, shortId } from './settingsUi.jsx';
import { serverMessage } from '@/lib/errorCopy.js';

// Settings → Retention: records kept past their retention date (the server
// compares each record's retention_until with today). Resolving records what
// was done. Collection and Status are the table's own filter chips (review
// R-15), marked `server`: the server applies them, with the same
// `source_collection` and `status` parameters as before. The page opens on
// "Status: Open"; removing that chip lists every status. Ticked open
// violations can be resolved together, with one comment (owner decision Q7,
// 2026-11-28: POST /retention-violations/bulk/resolve), by the roles that may
// resolve (OrgAdmin, AppAdmin, DPO).

const COLLECTIONS = ['dsar_requests', 'vendor_documents', 'api_keys', 'consent_events'];
// The server takes one value for each, so each filter is a single "is".
const COLLECTION_OPTIONS = COLLECTIONS.map((collection) => ({ value: collection, label: collection }));
const STATUS_OPTIONS = [{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }];
const DEFAULT_FILTERS = { status: 'open' };

/** "1 Oct 2026", with the full date and time in the tooltip. */
function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN');
}

function violationsText(count) {
  return count === 1 ? '1 violation' : `${count.toLocaleString('en-IN')} violations`;
}

/** The bulk Resolve (useBulkAction): one required comment for every ticked violation. */
function bulkResolveConfig(onDone) {
  return {
    label: 'Resolve',
    icon: CheckCheck,
    // Resolving again would overwrite how a violation was resolved, so only open ones go.
    disabled: (violations) => violations.some((violation) => violation.status !== 'open'),
    disabledReason: 'Some ticked violations are already resolved. Tick open ones only.',
    title: (count) => `Resolve ${violationsText(count)}?`,
    description: () => 'Each violation is marked resolved with your comment, which goes to the audit log. This does not delete the underlying rows: that happens under each collection\'s own purge policy.',
    confirmLabel: (count) => `Resolve ${violationsText(count)}`,
    field: { label: 'Comment', required: true },
    run: (violations, comment) => {
      const ids = [];
      for (const violation of violations) ids.push(violation._id);
      return settingsApi.bulkResolveRetention({ ids, comment });
    },
    idOf: (violation) => violation._id,
    labelOf: (violation) => violation.code || shortId(violation.source_id),
    failedAction: 'resolve the selected violations',
    onDone
  };
}

function buildColumns({ onResolve }) {
  return [
    {
      accessorKey: 'source_collection', header: 'Collection', size: 140,
      meta: { mono: true, filter: { type: 'single', server: true, options: COLLECTION_OPTIONS } }
    },
    { id: 'code', accessorFn: (violation) => violation.code || String(violation.source_id).slice(-6), header: 'Code / ID', size: 108, meta: { mono: true, hideable: false } },
    {
      id: 'retention_until', accessorFn: (violation) => violation.retention_until, header: 'Retention until', size: 124,
      cell: ({ row }) => {
        // Past its date and still open: that is the problem, so it reads in the critical colour.
        const overdue = row.original.status === 'open';
        return (
          <span className={cn('tabular-nums', overdue ? 'font-medium text-critical' : 'text-muted-foreground')} title={formatDateTime(row.original.retention_until)}>
            {formatDate(row.original.retention_until)}
          </span>
        );
      }
    },
    {
      id: 'detected', accessorFn: (violation) => violation.detected_at, header: 'Detected', size: 116,
      cell: ({ row }) => <RelativeTime value={row.original.detected_at} className="text-muted-foreground" />
    },
    {
      accessorKey: 'status', header: 'Status', size: 96,
      meta: { filter: { type: 'single', server: true, options: STATUS_OPTIONS } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'resolve', header: () => <span className="sr-only">Resolve</span>, size: 88,
      meta: { label: 'Resolve', sortable: false, searchable: false, hideable: false, align: 'right' },
      cell: ({ row }) => (row.original.status === 'open' ? <RowButton onClick={() => onResolve(row.original)}>Resolve</RowButton> : null)
    }
  ];
}

export function RetentionTab() {
  const [rows, setRows] = useState([]);
  // The table's server filters; null until the table has read them (from the URL).
  const [serverFilters, setServerFilters] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  async function refresh() {
    try {
      setLoading(true);
      setLoadError('');
      const params = {};
      if (serverFilters.source_collection) params.source_collection = serverFilters.source_collection;
      if (serverFilters.status) params.status = serverFilters.status;
      setRows(await settingsApi.listRetentionViolations(params));
    } catch {
      setLoadError('Failed to load');
    } finally {
      setLoading(false);
    }
  }
  const serverFiltersKey = JSON.stringify(serverFilters);
  useEffect(() => {
    if (serverFilters !== null) refresh();
  }, [serverFiltersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function closeResolve() {
    setResolveTarget(null);
    setComment('');
  }

  async function resolve(event) {
    event?.preventDefault();
    if (!resolveTarget || !comment.trim()) {
      toast.error('Comment required');
      return;
    }
    setBusy(true);
    try {
      await settingsApi.resolveViolation(resolveTarget._id, { comment });
      toast('Violation resolved');
      closeResolve();
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Resolve failed'));
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo(() => buildColumns({ onResolve: setResolveTarget }), []);
  const canResolve = useSelector((state) => canResolveRetention(state.auth?.user));
  const bulk = useBulkAction();
  const bulkActions = canResolve ? [bulk.actionFor(bulkResolveConfig(refresh))] : [];

  return (
    <SettingsSection
      title="Retention violations"
      description={<>Records kept past their retention date. Resolving one records what was done about it.<CountNote>{`${rows.length} rows`}</CountNote></>}
    >
      <TableFrame>
        <DataTable
          id="settings.retention"
          ariaLabel="Retention violations"
          columns={columns}
          data={rows}
          getRowId={(violation) => violation._id}
          loading={loading}
          error={loadError || null}
          onRetry={refresh}
          emptyState={{ title: 'No retention violations', description: 'Nothing has been kept past its retention date.' }}
          searchPlaceholder="Search violations"
          defaultFilters={DEFAULT_FILTERS}
          onServerFiltersChange={setServerFilters}
          bulkActions={bulkActions}
        />
      </TableFrame>

      <Dialog open={Boolean(resolveTarget)} onOpenChange={(open) => { if (!open) closeResolve(); }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Resolve violation</DialogTitle>
            <DialogDescription>
              Resolving records what action was taken. This does not delete the underlying row — that happens per the collection's own purge policy.
            </DialogDescription>
          </DialogHeader>
          <form id="retention-resolve-form" onSubmit={resolve}>
            <label htmlFor="retention-comment" className="mb-1.5 block text-sm font-medium">Comment *</label>
            <textarea id="retention-comment" rows={3} className={TEXTAREA_CLASS} value={comment} onChange={(event) => setComment(event.target.value)} required />
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeResolve}>Cancel</Button>
            <Button type="submit" form="retention-resolve-form" disabled={busy || !comment.trim()}>Resolve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {bulk.dialog}
    </SettingsSection>
  );
}

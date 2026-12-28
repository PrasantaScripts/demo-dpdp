import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { BookOpen, ChevronDown, Copy, RefreshCw } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { listAnalysisRuns } from '@/api/ui.api.js';
import { cn } from '@/lib/utils.js';
import { CodeBlock } from './CodeBlock.jsx';
import { CountNote, TableFrame, shortId } from './settingsUi.jsx';
import { describeAgentOutput, hasOutput } from './agentSummary.js';

// Settings → Analysis runs: a read-only list of the scans the analysis agents
// uploaded, filterable by application (the table's Application filter chip,
// marked `server`, sent as the same application_id parameter as before), plus
// how to connect from Python. Each run requests up to eight agents, so a row
// carries a coverage summary and the full breakdown lives in the detail sheet.
// There are no activate, roll back or delete actions here.

const IN_FLIGHT = ['requested', 'partial', 'received'];
const IN_FLIGHT_POLL_MS = 4000;
const IDLE_POLL_MS = 30000;

// All formatters read in the viewer's own timezone: mixing a UTC date with a
// local time would drift by a day either side of midnight.
function pad(number) { return String(number).padStart(2, '0'); }

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatFull(value) {
  return value ? `${formatDate(value)} ${formatTime(value)}` : '—';
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** One 8px square per requested agent, filled when that agent produced records. */
function AgentCoverage({ run }) {
  const requested = run.requested_agents || [];
  if (requested.length === 0) return <span className="text-muted-foreground">—</span>;
  const produced = requested.filter((agent) => hasOutput(run.counts?.[agent]));
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-[3px]" aria-hidden="true">
        {requested.map((agent) => {
          const done = hasOutput(run.counts?.[agent]);
          return (
            <span key={agent} title={`${agent} · ${done ? describeAgentOutput(agent, run.counts[agent]) || 'produced' : 'not produced'}`}
              className={cn('size-2 border', done ? 'border-success bg-success' : 'border-input bg-transparent')} />
          );
        })}
      </div>
      <span className="font-mono text-xs text-muted-foreground" aria-label={`${produced.length} of ${requested.length} agents produced`}>
        {produced.length}/{requested.length}
      </span>
    </div>
  );
}

function IssueBadges({ run }) {
  if (run.errors_count > 0) return <ToneBadge tone="critical" label={`${run.errors_count} errors`} />;
  if (run.warnings_count > 0) return <ToneBadge tone="warning" label={`${run.warnings_count} warnings`} />;
  return <span className="text-muted-foreground">—</span>;
}

function buildColumns({ appName, appOptions }) {
  return [
    {
      id: 'run', accessorFn: (run) => run.run_label || '(unlabelled)', header: 'Run', size: 160,
      meta: { hideable: false },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col py-1">
          <span className="truncate font-medium">{row.original.run_label || '(unlabelled)'}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">{shortId(row.original.run_id)}</span>
        </div>
      )
    },
    {
      id: 'application', accessorFn: (run) => appName(run.application_id), header: 'Application', size: 110,
      // The server lists one application's runs, or every application's: a single "is".
      meta: { filter: { type: 'single', server: true, options: appOptions }, wrap: true }
    },
    {
      accessorKey: 'status', header: 'Status', size: 118,
      meta: { filter: { type: 'multi' } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    { id: 'agents', header: 'Agents', size: 84, meta: { sortable: false, searchable: false }, cell: ({ row }) => <AgentCoverage run={row.original} /> },
    {
      id: 'ingested', accessorFn: (run) => run.ingested_at, header: 'Ingested', size: 96,
      cell: ({ row }) => (
        <div className="flex flex-col py-1">
          <span className="font-mono text-xs tabular-nums">{formatDate(row.original.ingested_at)}</span>
          <span className="text-xs text-muted-foreground">{row.original.activated_at ? `live ${formatTime(row.original.activated_at)}` : 'not activated'}</span>
        </div>
      )
    },
    {
      id: 'issues', accessorFn: (run) => (run.errors_count || 0) * 1000 + (run.warnings_count || 0), header: 'Issues', size: 100,
      meta: { searchable: false },
      cell: ({ row }) => <IssueBadges run={row.original} />
    }
  ];
}

/** Read-only breakdown of one run: what each agent produced, when it moved, and its bundle. */
function RunDetail({ run: openRun, appName, onClose }) {
  // Keep showing the last run while the sheet slides away after closing.
  const lastRunRef = useRef(null);
  if (openRun) lastRunRef.current = openRun;
  const run = openRun || lastRunRef.current;
  const requested = run?.requested_agents || [];
  const counts = run?.counts || {};
  const producedCount = requested.filter((agent) => hasOutput(counts[agent])).length;

  async function copyRunId() {
    try {
      await navigator.clipboard?.writeText?.(run.run_id);
    } finally {
      toast('Run id copied');
    }
  }

  return (
    <Sheet open={Boolean(openRun)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent>
        {run && (
          <>
            <SheetHeader>
              <SheetTitle>{run.run_label || '(unlabelled run)'}</SheetTitle>
              <SheetDescription className="break-all font-mono text-xs">{run.run_id}</SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={run.status} />
                <span className="text-sm text-foreground">{appName(run.application_id)}</span>
                {run.errors_count > 0 && <ToneBadge tone="critical" label={`${run.errors_count} errors`} />}
                {run.warnings_count > 0 && <ToneBadge tone="warning" label={`${run.warnings_count} warnings`} />}
                <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={copyRunId}>
                  <Copy aria-hidden="true" />
                  Copy id
                </Button>
              </div>

              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium text-foreground">Agents · {producedCount} of {requested.length} produced</h3>
                <ul className="divide-y divide-border border border-border">
                  {requested.map((agent) => (
                    <li key={agent} className="flex items-center gap-2 px-3 py-2">
                      <span aria-hidden="true" className={cn('size-2 border', hasOutput(counts[agent]) ? 'border-success bg-success' : 'border-input')} />
                      <span className="font-mono text-xs">{agent}</span>
                      <span className="ml-auto text-right text-sm">
                        {hasOutput(counts[agent])
                          ? <span className="font-mono text-xs tabular-nums">{describeAgentOutput(agent, counts[agent]) || 'produced'}</span>
                          : <span className="text-muted-foreground">not produced</span>}
                      </span>
                    </li>
                  ))}
                  {requested.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No agents requested.</li>}
                </ul>
              </section>

              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium text-foreground">Timeline</h3>
                <KeyValueList showEmpty items={[
                  { label: 'Ingested', value: formatFull(run.ingested_at), mono: true },
                  { label: 'Activated', value: formatFull(run.activated_at), mono: true },
                  { label: 'Superseded', value: formatFull(run.superseded_at), mono: true },
                  ...(run.superseded_by ? [{ label: 'Superseded by', value: shortId(run.superseded_by), mono: true }] : [])
                ]} />
              </section>

              {run.activation_note && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium text-foreground">Activation note</h3>
                  <p className="text-base text-foreground">{run.activation_note}</p>
                </section>
              )}

              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium text-foreground">Bundle</h3>
                <KeyValueList showEmpty items={[
                  { label: 'Size', value: formatBytes(run.bundle_size_bytes), mono: true },
                  { label: 'Checksum', value: run.bundle_checksum, mono: true },
                  { label: 'External ref', value: run.external_application_ref, mono: true }
                ]} />
              </section>
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

// "How to connect from Python", folded away until asked for. The ids are live:
// they follow the application chosen in the sidebar, so the sample is
// copy-paste ready.
function ConnectDocs({ open, onToggle, organization, app }) {
  const tenantId = organization?.id || organization?._id || '<tenant_id>';
  const appId = app?.id || '<application_id>';
  const appKey = app?.key || 'app';
  const externalRef = app?.external_ref || `application-${appKey}`;
  const base = window.location.origin.replace(/:\d+$/, ':4000');

  const sample = `# downstream-agents CLI (recommended — live logs, per-agent gates):
#   cd downstream-agents && python cli.py
#   mode: application entry · base URL: ${base} · your ingest key

# Raw HTTP — what the CLI does under the hood:
import httpx

BASE = "${base}"
KEY  = "dpdp_live_..."          # Settings -> API keys -> New key (type: ingest)
H    = {"X-Api-Key": KEY}       # the key itself binds tenant + application:
                                # tenant_id       ${tenantId}
                                # application_id  ${appId} (${app?.name || appKey})
                                # external_ref    ${externalRef}

httpx.get(f"{BASE}/api/v1/ingest/ping", headers=H)        # 1. preflight
run = httpx.post(f"{BASE}/api/v1/ingest/runs", headers=H,
                 json={"run_label": "my-run"}).json()["data"]

httpx.post(f"{BASE}/api/v1/ingest/agent-output", headers=H,   # 2. per agent
           json={"run_ref": run["run_id"], "agent": "ropa",
                 "content": {...}})   # strict-schema validated; 422 names the path

httpx.post(f"{BASE}/api/v1/ingest/run-complete", headers=H,   # 3. activate
           json={"run_ref": run["run_id"], "produced": ["ropa"], "failed": []})`;

  return (
    <div className="border border-border">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="state-layer flex w-full items-center gap-2 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="text-sm font-medium text-foreground">How to connect from Python</span>
        <span className="truncate text-sm text-muted-foreground">push analysis runs into {app?.name || 'this application'}</span>
        <ChevronDown className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-border p-3">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Mint an <b className="font-medium text-foreground">ingest</b> API key in Settings → API keys (the secret is shown once — copy it).</li>
            <li>Run the CLI, or use the raw HTTP below. The ids update when you switch application.</li>
          </ol>
          <p className="text-xs text-muted-foreground">Output contracts: <span className="font-mono">downstream-agents/docs/output_schemas.md</span></p>
          <CodeBlock code={sample} lang="python" maxHeightClass="max-h-96" />
        </div>
      )}
    </div>
  );
}

export function AnalysisRunsTab() {
  const appList = useSelector((state) => state.session?.appList || []);
  const currentAppId = useSelector((state) => state.session?.currentAppId);
  const organization = useSelector((state) => state.auth?.organization);
  // The table's server filters; null until the table has read them (from the URL).
  const [serverFilters, setServerFilters] = useState(null);
  const filtersReady = serverFilters !== null;
  const appFilter = serverFilters?.application || ''; // '' = all applications
  const [runs, setRuns] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [docsOpen, setDocsOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const pollRef = useRef(null);
  const runsRef = useRef(null); // latest runs, readable from the poll timer

  const refresh = useCallback(async () => {
    try {
      setLoadError('');
      const rows = await listAnalysisRuns(appFilter);
      runsRef.current = rows;
      setRuns(rows);
    } catch (error) {
      setLoadError(error?.response?.data?.error?.message || 'Failed to load runs');
    }
  }, [appFilter]);

  // Poll every 4 s while any run is in flight, else every 30 s. The timer
  // reads runsRef so re-scheduling never depends on the render cycle.
  useEffect(() => {
    if (!filtersReady) return undefined;
    let cancelled = false;
    function schedule() {
      const inFlight = (runsRef.current || []).some((run) => IN_FLIGHT.includes(run.status));
      pollRef.current = setTimeout(async () => {
        if (cancelled) return;
        await refresh();
        if (!cancelled) schedule();
      }, inFlight ? IN_FLIGHT_POLL_MS : IDLE_POLL_MS);
    }
    refresh().then(() => { if (!cancelled) schedule(); });
    return () => {
      cancelled = true;
      clearTimeout(pollRef.current);
    };
  }, [refresh, filtersReady]);

  const appName = useCallback(
    (id) => appList.find((application) => String(application.id) === String(id))?.name || shortId(id),
    [appList]
  );
  const sidebarApp = appList.find((application) => String(application.id) === String(currentAppId)) || appList[0];
  const appOptions = useMemo(
    () => appList.map((application) => ({ value: String(application.id), label: application.name })),
    [appList]
  );
  const columns = useMemo(() => buildColumns({ appName, appOptions }), [appName, appOptions]);

  return (
    <SettingsSection
      title="Analysis runs"
      description={(
        <>
          Scans of your systems and the lineage graph they built. Each application has one active run, and every screen reads it.
          {runs !== null && <CountNote>{`${runs.length} recent`}</CountNote>}
        </>
      )}
    >
      <ConnectDocs open={docsOpen} onToggle={() => setDocsOpen((value) => !value)} organization={organization} app={sidebarApp} />

      <TableFrame>
        <DataTable
          id="settings.analysis-runs"
          compactSettings
          ariaLabel="Analysis runs"
          columns={columns}
          data={runs || []}
          getRowId={(run) => run.run_id}
          loading={runs === null && !loadError}
          error={loadError || null}
          onRetry={refresh}
          onSelect={setSelected}
          emptyState={{ title: 'No runs yet', description: 'Runs appear here when the analysis agents upload one. See “How to connect from Python” above.' }}
          scopeNote="Searching the latest 25 runs only"
          searchPlaceholder="Search runs"
          onServerFiltersChange={setServerFilters}
          primaryAction={(
            <Button type="button" size="sm" variant="outline" onClick={refresh}>
              <RefreshCw aria-hidden="true" />
              Refresh
            </Button>
          )}
        />
      </TableFrame>

      <RunDetail run={selected} appName={appName} onClose={() => setSelected(null)} />
    </SettingsSection>
  );
}

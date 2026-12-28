import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { Button } from '../../components/primitives/button.jsx';
import { toast } from '../../components/primitives/sonner.jsx';
import { ScreenLayout, PageHeader, PageBody } from '../../components/layout/PageHeader.jsx';
import { ListDetailLayout } from '../../components/layout/ListDetailLayout.jsx';
import { EmptyState } from '../../components/display/EmptyState.jsx';
import { DataTable } from '../../components/data-table/index.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import * as consentApi from '../../api/consent.api.js';
import { ArchiveScreenDialog } from '../consent/designer/ArchiveScreenDialog.jsx';
import { ScreenCreateDialog } from './ScreenCreateDialog.jsx';
import { ScreenDetail } from './ScreenDetail.jsx';
import { SCREENS_COLUMNS, enName } from './screensColumns.jsx';
import { actionFailed } from '@/lib/errorCopy.js';

// /screens (hidden, kept): every consent screen of the application with its
// version and checks, archived ones included. Designing happens in the
// Consent manager (/consent).

/** "Consent manager / Consent screens": this page is part of the Consent manager module (review R-14). */
function ConsentManagerBreadcrumb() {
  return (
    <nav aria-label="Breadcrumb" className="w-full text-sm">
      <ol className="flex items-center gap-1.5 text-muted-foreground">
        <li>
          <Link
            to="/consent"
            className="text-foreground underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Consent manager
          </Link>
        </li>
        <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
        <li aria-current="page">Consent screens</li>
      </ol>
    </nav>
  );
}

export function ScreensPage() {
  usePageMeta({ title: 'Consent screens', crumb: 'Widget authoring & versions' });
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [lint, setLint] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  async function refresh() {
    try {
      setLoading(true);
      const data = await consentApi.listScreens();
      setRows(data); setErr('');
      if (selected) {
        const fresh = data.find((r) => r.id === selected.id);
        if (fresh) setSelected(fresh);
      }
    } catch { setErr('Failed to load screens'); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selected) return;
    consentApi.lintScreen(selected.id).then(setLint).catch(() => setLint(null));
  }, [selected?.id, selected?.version]); // eslint-disable-line react-hooks/exhaustive-deps

  async function publish() {
    if (!selected) return;
    setBusy(true);
    try {
      await consentApi.publishScreen(selected.id);
      toast('Screen published');
      await refresh();
    } catch (e) {
      const details = e?.response?.data?.error?.details;
      toast.error(details ? `Lint failed: ${details.map((d) => d.label).join(', ')}` : (e?.response?.data?.error?.message || actionFailed(`publish ${enName(selected)}`)));
    } finally { setBusy(false); }
  }

  // Confirmed in a dialog first (D-08); the same request as before.
  async function archive() {
    if (!selected) return;
    setBusy(true);
    try {
      await consentApi.archiveScreen(selected.id);
      toast('Archived');
      setArchiving(false);
      await refresh();
    } catch (e) { toast.error(e?.response?.data?.error?.message || actionFailed(`archive ${enName(selected)}`)); }
    finally { setBusy(false); }
  }

  const detail = selected
    ? <ScreenDetail screen={selected} lint={lint} busy={busy} onArchive={() => setArchiving(true)} onPublish={publish} />
    : <EmptyState title="Select a screen" description="Pick a screen from the list to see its detail and lint." />;

  return (
    <ScreenLayout>
      <PageHeader actions={<Button type="button" onClick={() => setCreateOpen(true)}><Plus aria-hidden="true" /> New screen</Button>}>
        <ConsentManagerBreadcrumb />
        <p className="text-sm text-muted-foreground">Consent widgets rendered inside host applications by the SDK.</p>
      </PageHeader>
      <PageBody>
        <ListDetailLayout
          storageKey="screens"
          defaultDetailSize={38}
          detailOpen={Boolean(selected)}
          onDetailOpenChange={(open) => { if (!open) setSelected(null); }}
          detailTitle={selected ? enName(selected) : 'Screen'}
          list={(
            <div className="flex min-h-0 flex-1 flex-col bg-card">
              <h2 className="flex shrink-0 items-baseline gap-2 px-6 pt-4 text-base font-medium text-foreground">
                Consent screens <span className="text-sm font-normal tabular-nums text-muted-foreground" data-row-count="">{rows.length}</span>
              </h2>
              <DataTable
                id="screens.all"
                columns={SCREENS_COLUMNS}
                data={rows}
                getRowId={(screen) => screen.display_id}
                loading={loading}
                error={err || null}
                onRetry={refresh}
                emptyState={{ title: 'No screens yet', description: 'Create your first consent widget.' }}
                selectedId={selected?.display_id ?? null}
                onSelect={(screen) => setSelected(screen)}
                searchPlaceholder="Search by ID or name…"
                ariaLabel="Consent screens"
              />
            </div>
          )}
          detail={detail}
        />
      </PageBody>

      <ScreenCreateDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(s) => { refresh(); setSelected(s); }} />
      <ArchiveScreenDialog
        record={archiving && selected ? { name: enName(selected), unsaved: false, widgets: [{ id: selected.display_id }] } : null}
        onCancel={() => setArchiving(false)}
        onConfirm={archive} />
    </ScreenLayout>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Archive, Plus } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import * as appsApi from '@/api/applications.api.js';
import { setAppList } from '@/app/store.js';
import { permissionsOf } from '@/lib/permissions.js';
import { cn } from '@/lib/utils.js';
import { GenerateNoticesDialog } from '../notices/GenerateNotices.jsx';
import { CONTROL_CLASS, CountNote, RowButton, TableFrame, TEXTAREA_CLASS } from './settingsUi.jsx';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';

// Settings → Applications: the products this deployment covers. Create and
// archive; "Generate notices" (content_edit) writes AI notices for every
// purpose of one application that has none.
//
// GET /applications is sent without a limit, so the server returns its first
// page of 20 (REDESIGN_NOTES.md §5.8); the table says so.

const ACCENTS = ['teal', 'indigo', 'rose', 'amber'];
// The accent colours the consent widget uses for each branding choice. They
// are a record's configuration shown as a swatch, not interface colour.
const ACCENT_SWATCH = { teal: '#2e6e60', indigo: '#4756b8', rose: '#b8496b', amber: '#c07f14' };
const EMPTY_FORM = { name: '', key: '', description: '', accent: 'teal', external_ref: '' };

function AccentSwatch({ accent }) {
  const colour = ACCENT_SWATCH[accent];
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-3 shrink-0 border border-border', !colour && 'bg-muted')}
      style={colour ? { backgroundColor: colour } : undefined}
    />
  );
}

function buildColumns({ canWriteNotices, onGenerate }) {
  const columns = [
    { accessorKey: 'name', header: 'Name', size: 136, meta: { hideable: false, wrap: true }, cell: ({ getValue }) => <span className="font-medium">{getValue()}</span> },
    { accessorKey: 'key', header: 'Key', size: 100, meta: { mono: true } },
    { accessorKey: 'external_ref', header: 'Graph id', size: 120, meta: { mono: true }, cell: ({ getValue }) => (getValue() ? <span title={getValue()}>{getValue()}</span> : <span className="text-muted-foreground">—</span>) },
    {
      accessorKey: 'status', header: 'Status', size: 90,
      meta: { filter: { type: 'multi' } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'accent', accessorFn: (application) => application.branding?.accent || '', header: 'Accent', size: 84,
      cell: ({ getValue }) => (
        <span className="inline-flex items-center gap-1.5">
          <AccentSwatch accent={getValue()} />
          {getValue() || <span className="text-muted-foreground">—</span>}
        </span>
      )
    }
  ];
  // Only for people who may write notices, and never on an archived application.
  if (canWriteNotices) {
    columns.push({
      id: 'generate', header: () => <span className="sr-only">Generate notices</span>, size: 140,
      meta: { label: 'Generate notices', sortable: false, searchable: false, align: 'right' },
      cell: ({ row }) => {
        const application = row.original;
        if (application.status === 'archived') return null;
        return (
          <RowButton title={`Write a notice with AI for every purpose of ${application.name} that has none`} onClick={() => onGenerate(application)}>
            Generate notices
          </RowButton>
        );
      }
    });
  }
  return columns;
}

export function ApplicationsTab() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  // AI notice generation (2026-11-16): who may write notices gets a Generate
  // notices button per application. `generateFor` is the one it is open for.
  const canWriteNotices = useSelector((state) => permissionsOf(state.auth?.user).includes('content_edit'));
  const [generateFor, setGenerateFor] = useState(null);

  // Also updates the app-wide list (sidebar, pages), so a new or archived
  // application shows everywhere without a reload (2026-11-13).
  async function refresh() {
    try {
      setLoading(true);
      const result = await appsApi.listApplications();
      setRows(result.data || []);
      dispatch(setAppList(result.data || []));
      setLoadError('');
    } catch {
      setLoadError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await appsApi.createApplication({
        name: form.name, key: form.key, description: form.description,
        branding: { accent: form.accent, logo_url: null, font: null },
        // The application's id in the analysis graph, which the analysis
        // agents push against (2026-11-27). Optional.
        ...(form.external_ref.trim() ? { external_ref: form.external_ref.trim() } : {})
      });
      toast('Application created');
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Create failed'));
    } finally {
      setBusy(false);
    }
  }

  async function archive(application) {
    try {
      await appsApi.archiveApplication(application.id);
      toast(`${application.name} archived`);
      setConfirmArchive(null);
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, actionFailed(`archive ${application.name}`)));
    }
  }

  const columns = useMemo(
    () => buildColumns({ canWriteNotices, onGenerate: setGenerateFor }),
    [canWriteNotices]
  );

  // Archive is destructive, so it sits in the row's menu, muted and last.
  // As before it needs no permission on screen: the server decides.
  function rowActions(application) {
    if (application.status === 'archived') return [];
    return [{ label: 'Archive', icon: Archive, destructive: true, onSelect: () => setConfirmArchive(application) }];
  }

  return (
    <SettingsSection
      title="Applications"
      description={<>The products this deployment covers.<CountNote>{`${rows.length} total`}</CountNote></>}
    >
      <TableFrame>
        <DataTable
          id="settings.applications"
          compactSettings
          ariaLabel="Applications"
          columns={columns}
          data={rows}
          loading={loading}
          error={loadError || null}
          onRetry={refresh}
          rowActions={rowActions}
          emptyState={{ title: 'No applications', description: 'Create one for each product whose personal data you track.', action: { label: 'Create application', onSelect: () => setCreateOpen(true) } }}
          scopeNote="Showing the first 20 applications"
          searchPlaceholder="Search applications"
          primaryAction={(
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" />
              Create application
            </Button>
          )}
        />
      </TableFrame>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Create application</DialogTitle>
            <DialogDescription>One application for each product whose personal data and consent you manage.</DialogDescription>
          </DialogHeader>
          <form id="app-create-form" onSubmit={create} className="flex flex-col gap-4">
            <div>
              <label htmlFor="app-name" className="mb-1.5 block text-sm font-medium">Name *</label>
              <input id="app-name" className={CONTROL_CLASS} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </div>
            <div>
              <label htmlFor="app-key" className="mb-1.5 block text-sm font-medium">Key * (URL-safe, 2-40 chars, [a-zA-Z0-9_-])</label>
              <input id="app-key" className={cn(CONTROL_CLASS, 'font-mono')} value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value })}
                pattern="[a-zA-Z0-9_-]{2,40}" required />
            </div>
            <div>
              <label htmlFor="app-description" className="mb-1.5 block text-sm font-medium">Description</label>
              <textarea id="app-description" rows={2} className={TEXTAREA_CLASS} value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div>
              <label htmlFor="app-external-ref" className="mb-1.5 block text-sm font-medium">Graph application id (optional — e.g. application-store)</label>
              <input id="app-external-ref" className={cn(CONTROL_CLASS, 'font-mono')} value={form.external_ref}
                onChange={(event) => setForm({ ...form, external_ref: event.target.value })}
                pattern="[A-Za-z0-9_.:-]{2,200}" placeholder="the Application id in the lineage graph" />
            </div>
            <fieldset>
              <legend className="mb-1.5 block text-sm font-medium">Accent</legend>
              <div className="flex h-9 items-center gap-2">
                {ACCENTS.map((accent) => (
                  <button
                    type="button"
                    key={accent}
                    title={accent}
                    aria-pressed={form.accent === accent}
                    onClick={() => setForm({ ...form, accent })}
                    className={cn(
                      'flex size-8 items-center justify-center border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                      form.accent === accent ? 'border-foreground' : 'border-input'
                    )}
                  >
                    <span className="size-5" style={{ backgroundColor: ACCENT_SWATCH[accent] }} aria-hidden="true" />
                  </button>
                ))}
                <span className="ml-1 text-sm text-muted-foreground">{form.accent}</span>
              </div>
            </fieldset>
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="app-create-form" disabled={busy}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(confirmArchive)} onOpenChange={(open) => { if (!open) setConfirmArchive(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive application?</AlertDialogTitle>
            <AlertDialogDescription>
              Archived applications reject SDK traffic. This can be reversed via the API.
              {' '}Application: <strong className="font-medium text-foreground">{confirmArchive?.name}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                // Stay open until the server answers; archive() closes it.
                event.preventDefault();
                archive(confirmArchive);
              }}
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {generateFor && <GenerateNoticesDialog application={generateFor} onClose={() => setGenerateFor(null)} />}
    </SettingsSection>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { Info, List, Plus, Trash2 } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { LoadingRows } from '@/components/display/EmptyState.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import * as appsApi from '@/api/applications.api.js';
import * as settingsApi from '@/api/settings.api.js';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';
import {
  CHECKBOX_CLASS, CONTROL_CLASS, CountNote, RowButton, SecretReveal, SELECT_CLASS, TableFrame
} from './settingsUi.jsx';

// Settings → Webhooks: where request (DSAR) events are delivered. Create an
// endpoint (its signing secret is shown once), delete one, and look at its
// latest deliveries.

const EVENTS = ['dsar.created', 'dsar.status_changed', 'dsar.responded', 'dsar.overdue'];

function EventList({ events }) {
  if (!events || events.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1 py-1">
      {events.map((event) => <Badge key={event} variant="outline" className="font-mono">{event}</Badge>)}
    </div>
  );
}

function buildColumns({ onDeliveries }) {
  return [
    { accessorKey: 'url', header: 'URL', size: 260, meta: { mono: true, hideable: false } },
    {
      id: 'events', accessorFn: (endpoint) => (endpoint.events || []).join(' '), header: 'Events', size: 196,
      meta: { wrap: true, sortable: false },
      cell: ({ row }) => <EventList events={row.original.events} />
    },
    {
      accessorKey: 'status', header: 'Status', size: 88,
      meta: { filter: { type: 'multi' } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'deliveries', header: () => <span className="sr-only">Deliveries</span>, size: 128,
      meta: { label: 'Deliveries', sortable: false, searchable: false, hideable: false, align: 'right' },
      cell: ({ row }) => (
        <RowButton onClick={() => onDeliveries(row.original)}>
          <List aria-hidden="true" />
          Deliveries
        </RowButton>
      )
    }
  ];
}

/** One delivery attempt in the deliveries sheet. */
function DeliveryRow({ delivery }) {
  return (
    <li className="flex flex-col gap-1 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <StatusBadge status={delivery.status} />
        <span className="font-mono text-xs text-foreground">{delivery.event}</span>
        <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{new Date(delivery.created_at).toLocaleString('en-IN')}</span>
      </div>
      <div className="text-sm text-muted-foreground">attempt {delivery.attempt} · response {delivery.response_code || '—'}</div>
    </li>
  );
}

export function WebhooksTab() {
  const [apps, setApps] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [secretReveal, setSecretReveal] = useState(null);
  const [deliveriesFor, setDeliveriesFor] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [form, setForm] = useState({ application_id: '', url: '', events: ['dsar.created', 'dsar.responded'] });
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      setLoading(true);
      const [applications, endpoints] = await Promise.all([appsApi.listApplications(), appsApi.listWebhookEndpoints()]);
      setApps(applications.data || []);
      setRows(endpoints || []);
      if (!form.application_id && applications.data?.[0]) setForm((current) => ({ ...current, application_id: applications.data[0].id }));
      setLoadError('');
    } catch {
      setLoadError('Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, []);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await appsApi.createWebhookEndpoint(form);
      setSecretReveal(created);
      setCreateOpen(false);
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Create failed'));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    try {
      await appsApi.deleteWebhookEndpoint(confirmDelete.id);
      toast('Endpoint deleted');
      setConfirmDelete(null);
      await refresh();
    } catch {
      toast.error(actionFailed('delete this endpoint'));
    }
  }

  async function openDeliveries(endpoint) {
    setDeliveriesFor(endpoint);
    // Clear the previous endpoint's rows so they never show under this one.
    setDeliveries([]);
    setDeliveriesLoading(true);
    try {
      setDeliveries(await settingsApi.listDeliveries({ endpoint_id: endpoint.id }));
    } catch {
      setDeliveries([]);
    } finally {
      setDeliveriesLoading(false);
    }
  }

  function toggleEvent(eventName) {
    setForm((current) => ({
      ...current,
      events: current.events.includes(eventName) ? current.events.filter((existing) => existing !== eventName) : [...current.events, eventName]
    }));
  }

  const columns = useMemo(() => buildColumns({ onDeliveries: openDeliveries }), []);

  // Deleting stops deliveries at once, so it sits in the row's menu, muted and last.
  function rowActions(endpoint) {
    return [{ label: 'Delete', icon: Trash2, destructive: true, onSelect: () => setConfirmDelete(endpoint) }];
  }

  return (
    <SettingsSection
      title="Webhook endpoints"
      description={<>Your services that receive request events: created, status changed, responded and overdue.<CountNote>{`${rows.length} configured`}</CountNote></>}
    >
      <TableFrame>
        <DataTable
          id="settings.webhooks"
          compactSettings
          ariaLabel="Webhook endpoints"
          columns={columns}
          data={rows}
          loading={loading}
          error={loadError || null}
          onRetry={refresh}
          rowActions={rowActions}
          emptyState={{ title: 'No endpoints', description: 'Add one to receive DSAR lifecycle events.', action: { label: 'Create endpoint', onSelect: () => setCreateOpen(true) } }}
          searchPlaceholder="Search endpoints"
          primaryAction={(
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" />
              Create endpoint
            </Button>
          )}
        />
      </TableFrame>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Create webhook endpoint</DialogTitle>
            <DialogDescription>Each delivery is signed, so your service can check it came from here.</DialogDescription>
          </DialogHeader>
          <form id="wh-form" onSubmit={create} className="flex flex-col gap-4">
            <div>
              <label htmlFor="wh-application" className="mb-1.5 block text-sm font-medium">Application</label>
              <select id="wh-application" className={SELECT_CLASS} value={form.application_id}
                onChange={(event) => setForm({ ...form, application_id: event.target.value })}>
                {apps.map((application) => <option key={application.id} value={application.id}>{application.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="wh-url" className="mb-1.5 block text-sm font-medium">URL * (https, or http://localhost / 127.0.0.1 in dev)</label>
              <input id="wh-url" className={CONTROL_CLASS} value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })}
                placeholder="https://your-service.example.com/hook" required />
            </div>
            <fieldset>
              <legend className="mb-1.5 block text-sm font-medium">Events</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {EVENTS.map((eventName) => (
                  <label key={eventName} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className={CHECKBOX_CLASS} checked={form.events.includes(eventName)} onChange={() => toggleEvent(eventName)} />
                    <span className="font-mono text-xs">{eventName}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="wh-form" disabled={busy}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(secretReveal)} onOpenChange={(open) => { if (!open) setSecretReveal(null); }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Endpoint created</DialogTitle>
            <DialogDescription className="break-all font-mono text-xs">{secretReveal?.url}</DialogDescription>
          </DialogHeader>
          {secretReveal && (
            <SecretReveal warning="This is the signing secret used for X-DPDP-Signature (HMAC-SHA256). Copy it now." secret={secretReveal.secret} />
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setSecretReveal(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(confirmDelete)} onOpenChange={(open) => { if (!open) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete endpoint?</AlertDialogTitle>
            <AlertDialogDescription>
              This will stop delivery of DSAR webhooks to <span className="break-all font-mono text-xs text-foreground">{confirmDelete?.url}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); remove(); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={Boolean(deliveriesFor)} onOpenChange={(open) => { if (!open) setDeliveriesFor(null); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Recent deliveries</SheetTitle>
            <SheetDescription className="break-all font-mono text-xs">{deliveriesFor?.url}</SheetDescription>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground" data-scope-note="">
              <Info className="size-3.5" aria-hidden="true" />
              Latest 100 deliveries
            </p>
            {deliveriesLoading && <LoadingRows rows={3} columns={3} />}
            {!deliveriesLoading && deliveries.length === 0 && <p className="text-sm text-muted-foreground">No deliveries recorded.</p>}
            {!deliveriesLoading && deliveries.length > 0 && (
              <ul className="divide-y divide-border border border-border">
                {deliveries.map((delivery) => <DeliveryRow key={delivery.id} delivery={delivery} />)}
              </ul>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </SettingsSection>
  );
}

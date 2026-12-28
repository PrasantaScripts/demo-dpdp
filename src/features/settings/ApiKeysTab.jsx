import React, { useEffect, useMemo, useState } from 'react';
import { Ban, Plus, RotateCw } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { DataTable } from '@/components/data-table/index.js';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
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
import { cn } from '@/lib/utils.js';
import { formatDay } from '@/lib/relativeTime.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/primitives/select.jsx';
import { CONTROL_CLASS, SecretReveal, SELECT_CLASS, TableFrame } from './settingsUi.jsx';
import { serverMessage } from '@/lib/errorCopy.js';

// Settings → API keys, per application: keys for the consent SDK ("sdk") and
// for analysis uploads ("ingest"). Create, rotate and revoke; a new or
// rotated secret is shown once.

const DAY_MS = 86400e3;
const EXPIRY_WARNING_DAYS = 30;

function defaultExpiry() {
  return new Date(Date.now() + 90 * DAY_MS).toISOString().slice(0, 10);
}

// One date format across the app (DESIGN.md §4, review R-16): "15 Feb 2027".
function formatDate(value) {
  return formatDay(value) || '—';
}

function buildColumns() {
  const soon = new Date(Date.now() + EXPIRY_WARNING_DAYS * DAY_MS);
  return [
    { accessorKey: 'name', header: 'Name', size: 122, meta: { hideable: false, wrap: true }, cell: ({ getValue }) => <span className="font-medium">{getValue()}</span> },
    {
      id: 'type', accessorFn: (key) => key.type || 'sdk', header: 'Type', size: 86,
      meta: { filter: { type: 'multi' } },
      cell: ({ getValue }) => <Badge variant={getValue() === 'ingest' ? 'info' : 'neutral'} className="font-mono">{getValue()}</Badge>
    },
    { id: 'prefix', accessorFn: (key) => `${key.key_prefix}…`, header: 'Prefix', size: 132, meta: { mono: true } },
    {
      accessorKey: 'status', header: 'Status', size: 100,
      meta: { filter: { type: 'multi' } },
      cell: ({ getValue }) => <StatusBadge status={getValue()} />
    },
    {
      id: 'expires', accessorFn: (key) => key.expires_at, header: 'Expires', size: 100,
      cell: ({ row }) => {
        const key = row.original;
        // Expires within 30 days and still active: say so, in the warning colour.
        const expiresSoon = new Date(key.expires_at) < soon && key.status === 'active';
        return (
          <span className={cn('tabular-nums', expiresSoon && 'font-medium text-warning')} data-expiring={expiresSoon ? 'true' : undefined}
            title={expiresSoon ? 'Expires within 30 days' : undefined}>
            {formatDate(key.expires_at)}
          </span>
        );
      }
    },
    {
      id: 'retention', accessorFn: (key) => key.retention_until, header: 'Retention', size: 108,
      cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatDate(row.original.retention_until)}</span>
    },
    {
      id: 'last_used', accessorFn: (key) => key.last_used_at, header: 'Last used', size: 104,
      cell: ({ row }) => <RelativeTime value={row.original.last_used_at} className="text-muted-foreground" />
    }
  ];
}

export function ApiKeysTab() {
  const [apps, setApps] = useState([]);
  const [appsLoaded, setAppsLoaded] = useState(false);
  const [appId, setAppId] = useState('');
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [rotateTarget, setRotateTarget] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [name, setName] = useState('');
  const [keyType, setKeyType] = useState('sdk');
  const [expires, setExpires] = useState(defaultExpiry);
  const [busy, setBusy] = useState(false);
  const [secretReveal, setSecretReveal] = useState(null);

  useEffect(() => {
    appsApi.listApplications().then((result) => {
      setApps(result.data || []);
      setAppsLoaded(true);
      if (!appId && result.data?.[0]) setAppId(result.data[0].id);
    });
  }, []);

  async function refresh() {
    if (!appId) return;
    try {
      setLoading(true);
      setKeys(await appsApi.listApiKeys(appId));
      setLoadError('');
    } catch {
      setLoadError('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { refresh(); }, [appId]);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await appsApi.createApiKey(appId, { name, type: keyType, expires_at: new Date(expires).toISOString() });
      setSecretReveal({ ...created, action: 'created' });
      setCreateOpen(false);
      setName('');
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Create failed'));
    } finally {
      setBusy(false);
    }
  }

  async function rotate(event) {
    event?.preventDefault();
    if (!rotateTarget) return;
    setBusy(true);
    try {
      const rotated = await appsApi.rotateApiKey(rotateTarget.id, { expires_at: new Date(expires).toISOString() });
      setSecretReveal({ ...rotated, action: 'rotated' });
      setRotateTarget(null);
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Rotate failed'));
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      await appsApi.revokeApiKey(revokeTarget.id);
      toast('Key revoked');
      setRevokeTarget(null);
      await refresh();
    } catch (error) {
      toast.error(serverMessage(error, 'Revoke failed'));
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo(() => buildColumns(), []);

  // Active keys only, as before. Revoking cannot be undone, so it is muted and last.
  function rowActions(key) {
    if (key.status !== 'active') return [];
    return [
      { label: 'Rotate', icon: RotateCw, onSelect: () => setRotateTarget(key) },
      { label: 'Revoke', icon: Ban, destructive: true, onSelect: () => setRevokeTarget(key) }
    ];
  }

  // With no application there is nothing to hold keys yet.
  const noApplications = appsLoaded && apps.length === 0;

  return (
    <SettingsSection
      title="API keys"
      description={<>Keys for the consent SDK and for analysis uploads, <span>per application</span>.</>}
    >
      <TableFrame>
        <DataTable
          id="settings.api-keys"
          compactSettings
          ariaLabel="API keys"
          columns={columns}
          data={keys}
          loading={loading && !noApplications}
          error={loadError || null}
          onRetry={refresh}
          rowActions={rowActions}
          emptyState={noApplications
            ? { title: 'No applications yet', description: 'Create an application first; its keys are listed here.' }
            : { title: 'No API keys', description: 'Create one for the consent SDK or for analysis uploads.', action: { label: 'Create key', onSelect: () => setCreateOpen(true) } }}
          searchPlaceholder="Search keys"
          toolbarExtra={(
            // Keys belong to one application, so this is a choice of which one
            // (always set), not a filter that can be removed.
            <Select value={String(appId)} onValueChange={setAppId} disabled={noApplications}>
              <SelectTrigger aria-label="Application" className="h-8 w-auto max-w-[220px] gap-1.5 text-sm">
                <span className="text-muted-foreground">Application:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {apps.map((application) => <SelectItem key={application.id} value={String(application.id)}>{application.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          primaryAction={(
            <Button size="sm" onClick={() => setCreateOpen(true)} disabled={noApplications}>
              <Plus aria-hidden="true" />
              Create key
            </Button>
          )}
        />
      </TableFrame>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>For {apps.find((application) => application.id === appId)?.name || 'this application'}. The secret is shown once, after you create it.</DialogDescription>
          </DialogHeader>
          <form id="key-create-form" onSubmit={create} className="flex flex-col gap-4">
            <div>
              <label htmlFor="key-name" className="mb-1.5 block text-sm font-medium">Name *</label>
              <input id="key-name" className={CONTROL_CLASS} value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div>
              <label htmlFor="key-type" className="mb-1.5 block text-sm font-medium">Type * (immutable)</label>
              <select id="key-type" className={SELECT_CLASS} value={keyType} onChange={(event) => setKeyType(event.target.value)}>
                <option value="sdk">sdk — consent widget / SDK endpoints</option>
                <option value="ingest">ingest — downstream-agents CLI pushes analysis runs</option>
              </select>
            </div>
            <div>
              <label htmlFor="key-expires" className="mb-1.5 block text-sm font-medium">Expires at * (max 2 years ahead)</label>
              <input id="key-expires" type="date" className={CONTROL_CLASS} value={expires} onChange={(event) => setExpires(event.target.value)} required />
            </div>
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="key-create-form" disabled={busy}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rotateTarget)} onOpenChange={(open) => { if (!open) setRotateTarget(null); }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{`Rotate ${rotateTarget?.name}?`}</DialogTitle>
            <DialogDescription>A new key will be issued and the old key will be revoked immediately.</DialogDescription>
          </DialogHeader>
          <form id="key-rotate-form" onSubmit={rotate}>
            <label htmlFor="key-rotate-expires" className="mb-1.5 block text-sm font-medium">New expires_at</label>
            <input id="key-rotate-expires" type="date" className={CONTROL_CLASS} value={expires} onChange={(event) => setExpires(event.target.value)} />
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRotateTarget(null)}>Cancel</Button>
            <Button type="submit" form="key-rotate-form" disabled={busy}>Rotate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(revokeTarget)} onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>This is irreversible. Any SDK using this key will start returning 401.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy}
              onClick={(event) => { event.preventDefault(); revoke(); }}>
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={Boolean(secretReveal)} onOpenChange={(open) => { if (!open) setSecretReveal(null); }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{`Key ${secretReveal?.action || 'created'}`}</DialogTitle>
            <DialogDescription>{secretReveal?.name}</DialogDescription>
          </DialogHeader>
          {secretReveal && (
            <SecretReveal warning="This secret is displayed once. Copy it now — you will not see it again." secret={secretReveal.secret} />
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setSecretReveal(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}

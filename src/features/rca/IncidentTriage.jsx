import React, { useState } from 'react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import { ToggleGroup, ToggleGroupItem } from '@/components/primitives/toggle-group.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { DisabledReason } from '@/components/display/DisabledReason.jsx';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';
import { formatExact } from '@/lib/relativeTime.js';
import * as incidentsApi from '@/api/incidents.api.js';
import { PICK_APPLICATION_REASON, TRIAGE_STATUSES, triageApplicationOf, triageLabel } from './triage.js';

// The selected incident's triage (owner decision Q7, 2026-11-28): everyone
// with Root cause sees it; OrgAdmin, AppAdmin and DPO can change it with
// PUT /incidents/:ref/triage. The incident itself stays read-only.

function TriageRecord({ triage }) {
  const parts = [];
  if (triage.updated_by_name) parts.push(triage.updated_by_name);
  if (triage.updated_at) parts.push(formatExact(triage.updated_at));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={triage.status || 'open'} label={triageLabel(triage.status)} />
        {parts.length > 0 && <span className="text-xs text-muted-foreground">{parts.join(' · ')}</span>}
      </div>
      {triage.note && <p className="text-pretty text-sm text-foreground">{triage.note}</p>}
    </div>
  );
}

function TriageForm({ row, applicationId, onChanged }) {
  const [status, setStatus] = useState(row.triageStatus);
  const [note, setNote] = useState(row.triage.note || '');
  const [busy, setBusy] = useState(false);
  const unchanged = status === row.triageStatus && note.trim() === (row.triage.note || '');
  const noteId = `triage-note-${row.id}`;

  async function save() {
    setBusy(true);
    try {
      await incidentsApi.setIncidentTriage(row.ref, { application_id: applicationId, status, note: note.trim() });
      toast(`${row.id}: ${triageLabel(status).toLowerCase()}`);
      await onChanged();
    } catch (error) {
      toast.error(serverMessage(error, actionFailed(`save the triage of ${row.id}`)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        type="single"
        value={status}
        onValueChange={(next) => { if (next) setStatus(next); }}
        aria-label="Triage status"
        variant="outline"
        className="flex-wrap justify-start gap-1"
        disabled={!applicationId || busy}
      >
        {TRIAGE_STATUSES.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value} size="sm" className="px-2.5">
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={noteId}>Note</Label>
        <Textarea id={noteId} rows={2} value={note} disabled={!applicationId || busy} onChange={(event) => setNote(event.target.value)} />
      </div>
      <div>
        <DisabledReason reason={applicationId ? null : PICK_APPLICATION_REASON}>
          <Button size="sm" variant="outline" disabled={!applicationId || busy || unchanged} onClick={save}>
            {busy ? 'Saving…' : 'Save triage'}
          </Button>
        </DisabledReason>
      </div>
    </div>
  );
}

/**
 * @param {{ row: Object, canTriage: boolean, currentAppId: string|null, onChanged: () => Promise<void>|void }} props
 */
export function IncidentTriage({ row, canTriage, currentAppId, onChanged }) {
  // A fresh form after each save (the refetched triage is the new starting point).
  const formKey = `${row.id}:${row.triageStatus}:${row.triage.note || ''}`;
  return (
    <section aria-labelledby={`triage-heading-${row.id}`} className="mb-6 flex flex-col gap-3 border border-border p-4" data-incident-triage="">
      <h3 id={`triage-heading-${row.id}`} className="text-balance text-base font-semibold text-foreground">Triage</h3>
      <TriageRecord triage={row.triage} />
      {canTriage && <TriageForm key={formKey} row={row} applicationId={triageApplicationOf(row, currentAppId)} onChanged={onChanged} />}
    </section>
  );
}

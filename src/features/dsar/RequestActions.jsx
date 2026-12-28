import React, { useState } from 'react';
import { Ban, Play, Send } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { DisabledReason } from '@/components/display/DisabledReason.jsx';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';
import * as dsarApi from '@/api/dsar.api.js';

// The state moves of the selected request (owner decision Q8, 2026-11-28),
// each offered only when the row allows it (`allowed_transitions`):
// "Start work" (in_progress) and "Reject" (rejected) through
// POST /dsars/:record_id/transition, and "Send & mark responded" (responded:
// in progress or overdue, as ui_spec §2 has it) through
// POST /dsars/:record_id/respond with the response draft. Every write
// refetches the desk (`onChanged`).

function RespondDialog({ row, open, onOpenChange, busy, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark {row.id} responded?</AlertDialogTitle>
          <AlertDialogDescription>
            The request is marked responded and the response draft is saved as its answer. The desk does not email
            the principal: send the draft through the channel the request came in.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button onClick={onConfirm} disabled={busy}>{busy ? 'Saving…' : 'Send & mark responded'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RejectDialog({ row, open, onOpenChange, busy, onConfirm }) {
  const [reason, setReason] = useState('');
  const fieldId = `reject-reason-${row.id}`;

  function changeOpen(next) {
    if (busy) return;
    if (!next) setReason('');
    onOpenChange(next);
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent>
        <form onSubmit={(event) => { event.preventDefault(); if (reason.trim()) onConfirm(reason.trim()); }} className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {row.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              The request is closed as rejected. The reason is kept in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={fieldId}>Reason *</Label>
            <Textarea id={fieldId} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={busy}>Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={busy || !reason.trim()}>{busy ? 'Rejecting…' : 'Reject request'}</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * @param {{ row: Object, canReject: boolean, onChanged: () => Promise<void> | void }} props
 */
export function RequestActions({ row, canReject, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const recordId = row.request.record_id;
  if (!recordId) return null;

  const allowed = row.request.allowed_transitions || [];
  const draft = row.request.draft || '';
  const showStart = allowed.includes('in_progress');
  const showReject = canReject && allowed.includes('rejected');
  const showRespond = allowed.includes('responded');
  if (!showStart && !showReject && !showRespond) return null;

  async function run(write, doneText, failedAction) {
    setBusy(true);
    try {
      await write();
      toast(doneText);
      setDialog(null);
      await onChanged();
    } catch (error) {
      toast.error(serverMessage(error, actionFailed(failedAction)));
    } finally {
      setBusy(false);
    }
  }

  const startWork = () => run(
    () => dsarApi.transitionDsar(recordId, { to: 'in_progress' }),
    `${row.id} is in progress`,
    `start work on ${row.id}`
  );
  const reject = (reason) => run(
    () => dsarApi.transitionDsar(recordId, { to: 'rejected', comment: reason }),
    `${row.id} rejected`,
    `reject ${row.id}`
  );
  const respond = () => run(
    () => dsarApi.respondDsar(recordId, { response_text: draft }),
    `${row.id} marked responded`,
    `mark ${row.id} responded`
  );

  return (
    <>
      {showStart && (
        <Button variant="outline" size="sm" disabled={busy} onClick={startWork}>
          <Play aria-hidden="true" />Start work
        </Button>
      )}
      {showRespond && (
        <DisabledReason reason={draft ? null : 'There is no response draft to send yet.'}>
          <Button variant="outline" size="sm" disabled={busy || !draft} onClick={() => setDialog('respond')}>
            <Send aria-hidden="true" />Send & mark responded
          </Button>
        </DisabledReason>
      )}
      {showReject && (
        <Button variant="outline" size="sm" disabled={busy} onClick={() => setDialog('reject')}>
          <Ban aria-hidden="true" />Reject
        </Button>
      )}
      <RespondDialog row={row} open={dialog === 'respond'} onOpenChange={(open) => setDialog(open ? 'respond' : null)} busy={busy} onConfirm={respond} />
      <RejectDialog row={row} open={dialog === 'reject'} onOpenChange={(open) => setDialog(open ? 'reject' : null)} busy={busy} onConfirm={reject} />
    </>
  );
}

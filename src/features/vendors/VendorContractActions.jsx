import React, { useState } from 'react';
import { FileText, ShieldCheck } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/primitives/alert-dialog.jsx';
import { DisabledReason } from '@/components/display/DisabledReason.jsx';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';
import * as vendorsApi from '@/api/vendors.api.js';

// The contract actions of the selected vendor (SCREEN_SPECS §6).
// "Generate DPA draft" is still the demo it was (C-09). "Mark contract
// active" is POST /vendors/:record_id/activate (owner decision Q8,
// 2026-11-28); the server refuses while the checklist has gaps.

export const DPA_DEMO_TOAST = 'Static demo — DPA drafting lands with dynamic data';

export const NO_RECORD_REASON = 'This processor comes from the lineage graph and has no vendor record yet, so its contract state cannot be set here.';

// Statuses where the contract still has to be drafted: drafting is the next
// step, so it is the primary action (review finding R-05).
const NEEDS_DRAFT_STATUSES = ['missing', 'in progress'];

function GenerateDpaDraft({ row, variant }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size="sm"><FileText aria-hidden="true" />Generate DPA draft</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Generate a DPA draft for {row.name}?</AlertDialogTitle>
          <AlertDialogDescription>This action is not connected yet, so nothing is saved or sent.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => toast(DPA_DEMO_TOAST)}>Generate DPA draft</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** The checklist gaps the server named ("… not marked complete"), for the error toast. */
function gapsOf(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details) || details.length === 0) return undefined;
  const lines = [];
  for (const detail of details) lines.push(detail.message || String(detail));
  return lines.join(' · ');
}

function MarkContractActive({ row, variant, checklistText, onChanged }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function activate() {
    setBusy(true);
    try {
      await vendorsApi.activateVendor(row.recordId);
      toast(`Contract with ${row.name} marked active`);
      setOpen(false);
      await onChanged();
    } catch (error) {
      toast.error(serverMessage(error, actionFailed(`mark the contract with ${row.name} active`)), { description: gapsOf(error) });
    } finally {
      setBusy(false);
    }
  }

  const button = (
    <Button variant={variant} size="sm" disabled={!row.recordId || busy} onClick={() => setOpen(true)}>
      <ShieldCheck aria-hidden="true" />Mark contract active
    </Button>
  );
  if (!row.recordId) return <DisabledReason reason={NO_RECORD_REASON}>{button}</DisabledReason>;

  return (
    <>
      {button}
      <AlertDialog open={open} onOpenChange={(next) => { if (!busy) setOpen(next); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark the contract with {row.name} active?</AlertDialogTitle>
            <AlertDialogDescription>
              {checklistText} The server checks every clause and refuses while any is not in place.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button onClick={activate} disabled={busy}>{busy ? 'Saving…' : 'Mark contract active'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * @param {{ row: Object, checklistText: string, canManage: boolean, onChanged: () => Promise<void> | void }} props
 */
export function VendorContractActions({ row, checklistText, canManage, onChanged }) {
  const needsDraft = NEEDS_DRAFT_STATUSES.includes(String(row.status || '').toLowerCase());
  return (
    <div className="flex flex-wrap gap-2">
      <GenerateDpaDraft row={row} variant={needsDraft ? 'default' : 'outline'} />
      {canManage && (
        <MarkContractActive
          key={row.key}
          row={row}
          variant={needsDraft ? 'outline' : 'default'}
          checklistText={checklistText}
          onChanged={onChanged}
        />
      )}
    </div>
  );
}

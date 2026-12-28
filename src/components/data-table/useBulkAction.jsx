import React, { useState } from 'react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { Textarea } from '@/components/primitives/textarea.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { actionFailed, serverMessage } from '@/lib/errorCopy.js';
import { summariseBulkResult } from '@/lib/bulkResult.js';

// The one way every screen runs a bulk action (docs/DESIGN.md §8, bulk bar):
// a confirm dialog that states the count and the effect (and asks for the
// comment or reason the endpoint needs), a busy state, then a toast that
// sums up the result ("12 updated · 2 not changed") and lists each row that
// did not change with the reason, then a refetch, then the selection cleared.
//
//   const bulk = useBulkAction();
//   <DataTable bulkActions={[bulk.actionFor({ label: 'Resolve', … })]} />
//   {bulk.dialog}

// More failures than this are summed up as "and N more".
const LISTED_FAILURES = 6;

function FailureList({ failures }) {
  const shown = failures.slice(0, LISTED_FAILURES);
  const hidden = failures.length - shown.length;
  return (
    <ul className="mt-1 flex flex-col gap-0.5" data-bulk-failures="">
      {shown.map((failure) => (
        <li key={failure.id}><span className="font-mono text-xs">{failure.label}</span>: {failure.message}</li>
      ))}
      {hidden > 0 && <li>and {hidden.toLocaleString('en-IN')} more</li>}
    </ul>
  );
}

function BulkConfirmDialog({ pending, text, onTextChange, busy, onConfirm, onCancel }) {
  const config = pending?.config;
  const count = pending ? pending.records.length : 0;
  const field = config?.field;
  const missingText = Boolean(field?.required) && !text.trim();
  return (
    <AlertDialog open={Boolean(pending)} onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      {config && (
        <AlertDialogContent>
          <form onSubmit={(event) => { event.preventDefault(); if (!missingText) onConfirm(); }} className="flex flex-col gap-4">
            <AlertDialogHeader>
              <AlertDialogTitle>{config.title(count)}</AlertDialogTitle>
              <AlertDialogDescription>{config.description(count)}</AlertDialogDescription>
            </AlertDialogHeader>
            {field && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bulk-action-text">{field.label}{field.required ? ' *' : ''}</Label>
                <Textarea id="bulk-action-text" rows={3} value={text} placeholder={field.placeholder} onChange={(event) => onTextChange(event.target.value)} />
              </div>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy}>Cancel</AlertDialogCancel>
              <Button type="submit" variant={config.destructive ? 'destructive' : 'default'} disabled={busy || missingText}>
                {busy ? 'Working…' : config.confirmLabel(count)}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}

/**
 * @typedef {Object} BulkActionConfig
 * @property {string} label                    the bulk bar button
 * @property {any} [icon]
 * @property {boolean} [destructive]
 * @property {boolean|((records: Object[]) => boolean)} [disabled]
 * @property {string|null|((records: Object[]) => string|null)} [disabledReason]
 * @property {(count: number) => string} title          "Start work on 3 requests?"
 * @property {(count: number) => string} description    what will happen
 * @property {(count: number) => string} confirmLabel   the dialog's button
 * @property {{ label: string, required?: boolean, placeholder?: string }} [field]  a comment, reason or note
 * @property {(records: Object[], text: string) => Promise<{ results: Object[], succeeded: number, failed: number }>} run
 * @property {(record: Object) => string} idOf          the id the request carries for a row
 * @property {(record: Object) => string} labelOf       the id people see for a row
 * @property {(record: Object|null, error: Object) => string|null} [describeFailure]
 * @property {string} failedAction                      for the error toast: "start work on the requests"
 * @property {() => Promise<void>|void} [onDone]        refetch the screen
 */
export function useBulkAction() {
  const [pending, setPending] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function confirm() {
    const { config, records, clearSelection } = pending;
    setBusy(true);
    try {
      const answer = await config.run(records, text.trim());
      const { line, failures } = summariseBulkResult(answer, {
        records, idOf: config.idOf, labelOf: config.labelOf, describeFailure: config.describeFailure
      });
      if (failures.length > 0) {
        // Long enough to read the list.
        toast(line, { description: <FailureList failures={failures} />, duration: 12000 });
      } else {
        toast(line);
      }
      setPending(null);
      clearSelection();
      await config.onDone?.();
    } catch (error) {
      // The whole request was refused (400, 403): nothing changed.
      toast.error(serverMessage(error, actionFailed(config.failedAction)));
    } finally {
      setBusy(false);
    }
  }

  /** The DataTable bulk action for `config`: it opens the confirm dialog. */
  function actionFor(config) {
    return {
      label: config.label,
      icon: config.icon,
      destructive: config.destructive,
      disabled: (records) => busy || Boolean(typeof config.disabled === 'function' ? config.disabled(records) : config.disabled),
      disabledReason: config.disabledReason,
      onSelect: (records, { clearSelection }) => {
        setText('');
        setPending({ config, records, clearSelection });
      }
    };
  }

  const dialog = (
    <BulkConfirmDialog
      pending={pending}
      text={text}
      onTextChange={setText}
      busy={busy}
      onConfirm={confirm}
      onCancel={() => setPending(null)}
    />
  );

  return { actionFor, dialog, busy };
}

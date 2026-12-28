import React, { useState } from 'react';
import { Button } from '../../../components/primitives/button.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '../../../components/primitives/alert-dialog.jsx';

/**
 * Confirms Archive (or Discard, for a screen never saved) before anything is
 * sent (D-08, TC-OVL-02). `record` is the screens-table row; null when closed.
 */
export function ArchiveScreenDialog({ record, onCancel, onConfirm }) {
  const [working, setWorking] = useState(false);
  const open = Boolean(record);
  const unsaved = record?.unsaved;
  const ids = (record?.widgets || []).map((widget) => widget.id).filter(Boolean);

  async function confirm() {
    setWorking(true);
    try {
      await onConfirm();
    } finally {
      setWorking(false);
    }
  }

  let description = '';
  if (unsaved) description = 'This screen was never saved. Its changes are lost.';
  else if (ids.length > 1) description = `Its ${ids.length} screens (${ids.join(', ')}) stop being offered to your app and leave this list. Published versions stay in the record.`;
  else description = `${ids[0] || 'The screen'} stops being offered to your app and leaves this list. Published versions stay in the record.`;

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && !working) onCancel(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{unsaved ? `Discard “${record?.name}”?` : `Archive “${record?.name}”?`}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={working}>Cancel</AlertDialogCancel>
          {/* A plain button: an AlertDialogAction would close the dialog before the request finishes. */}
          <Button type="button" variant="destructive" disabled={working} aria-busy={working || undefined} onClick={confirm}>
            {unsaved ? 'Discard' : (working ? 'Archiving…' : 'Archive')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

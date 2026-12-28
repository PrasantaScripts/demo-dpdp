import React, { useEffect, useId, useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from '@/components/primitives/dialog.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';

/**
 * Names a new saved view, or renames one. `mode` is 'create' or 'rename';
 * the dialog is closed when `mode` is null.
 */
export function SavedViewDialog({ mode, initialName = '', onSubmit, onClose }) {
  const [name, setName] = useState(initialName);
  const inputId = useId();

  useEffect(() => {
    if (mode) setName(initialName);
  }, [mode, initialName]);

  const isRename = mode === 'rename';
  const trimmed = name.trim();

  function submit(event) {
    event.preventDefault();
    if (trimmed) onSubmit(trimmed);
  }

  return (
    <Dialog open={Boolean(mode)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{isRename ? 'Rename view' : 'Save view'}</DialogTitle>
            <DialogDescription>
              {isRename
                ? 'The view keeps its filters, sort and columns.'
                : 'Saves the search, filters, sort, columns and density, for you only.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor={inputId}>Name</Label>
            <Input id={inputId} value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoFocus />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!trimmed}>{isRename ? 'Rename view' : 'Save view'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

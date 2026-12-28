import React, { useCallback, useRef, useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';

/**
 * A blocking confirmation for Notice design (docs/DESIGN.md §7): centred,
 * Escape and Cancel close it, and a destructive choice uses the critical
 * button. `children` sit between the description and the buttons (the
 * Generate notices language chooser).
 *
 *   <ConfirmDialog open onOpenChange title description confirmLabel onConfirm tone="danger" />
 */
export function ConfirmDialog({
  open, onOpenChange, title, description, children,
  tone = 'primary', confirmLabel = 'Continue', cancelLabel = 'Cancel', confirmDisabled = false, onConfirm, wide = false
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className={wide ? 'max-w-2xl' : undefined}
        // Escape closes this dialog only: stopped here, it never reaches the
        // sheet or dialog underneath, which close on Escape too.
        onEscapeKeyDown={(event) => event.stopPropagation()}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className={description ? undefined : 'sr-only'}>
            {description || title}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children && <div className="min-w-0">{children}</div>}
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="alert-cancel">{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            data-testid="alert-confirm"
            variant={tone === 'danger' ? 'destructive' : 'default'}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * The same dialog asked as a question that is awaited, like window.confirm:
 *
 *   const { confirm, confirmDialog } = useConfirmDialog();
 *   if (!(await confirm({ title: 'Replace the text?', tone: 'danger' }))) return;
 *   …and render {confirmDialog} somewhere in the component.
 *
 * Resolves true on confirm, false on Cancel or Escape.
 */
export function useConfirmDialog() {
  const [options, setOptions] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback((nextOptions) => new Promise((resolve) => {
    resolveRef.current = resolve;
    setOptions(nextOptions);
  }), []);

  // Answers once: confirming also closes the dialog, which must not answer again.
  function answer(value) {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setOptions(null);
    resolve?.(value);
  }

  const confirmDialog = (
    <ConfirmDialog
      open={!!options}
      onOpenChange={(open) => { if (!open) answer(false); }}
      onConfirm={() => answer(true)}
      {...(options || {})}
    />
  );
  return { confirm, confirmDialog };
}

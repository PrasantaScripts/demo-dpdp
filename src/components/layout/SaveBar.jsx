import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/primitives/button.jsx';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/primitives/alert-dialog.jsx';
import { prefersReducedMotion } from '@/components/theme/ThemeProvider.jsx';
import { cn } from '@/lib/utils.js';

const ENTER_DURATION_MS = 160;
const REDUCED_MOTION_FADE_MS = 100;
const FALLBACK_EASE_STANDARD = 'cubic-bezier(0.2, 0, 0, 1)';

function readEaseStandard() {
  const value = window.getComputedStyle(document.documentElement).getPropertyValue('--ease-standard').trim();
  return value || FALLBACK_EASE_STANDARD;
}

/** Slides the bar up 8px and fades it in; only fades under reduced motion. */
function playEnterAnimation(element) {
  if (!element || typeof element.animate !== 'function') return;
  const easing = readEaseStandard();
  if (prefersReducedMotion()) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED_MOTION_FADE_MS, easing });
    return;
  }
  element.animate(
    [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' }
    ],
    { duration: ENTER_DURATION_MS, easing }
  );
}

/**
 * Sticky bar at the bottom of a settings content region, shown while a form
 * has unsaved changes (docs/DESIGN.md §8). Pair it with useUnsavedChangesGuard.
 *
 *   <SaveBar visible={isDirty} saving={isSaving} onSave={save} onDiscard={reset} />
 *
 * Its negative margins bleed it over SettingsLayout's content padding
 * (px-8 py-6) so it spans the column and sits flush with the bottom; adjust
 * with `className` (e.g. "-mx-6 -mb-5 px-6") inside other containers.
 * It leaves instantly: once the changes are saved or discarded there is
 * nothing left to watch.
 */
export function SaveBar({
  visible,
  onSave,
  onDiscard,
  saving = false,
  message = 'You have unsaved changes',
  saveLabel = 'Save changes',
  className
}) {
  const barRef = useRef(null);

  useEffect(() => {
    if (visible) playEnterAnimation(barRef.current);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={barRef}
      data-slot="save-bar"
      className={cn(
        'sticky bottom-0 z-10 -mx-8 -mb-6 mt-6 flex flex-wrap items-center gap-3 border-t border-border bg-card px-8 py-3',
        className
      )}
    >
      <p className="min-w-0 flex-1 text-sm text-foreground" role="status">{message}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onDiscard} disabled={saving}>
          Discard
        </Button>
        <Button type="button" onClick={onSave} disabled={saving} aria-busy={saving || undefined}>
          {saving ? 'Saving…' : saveLabel}
        </Button>
      </div>
    </div>
  );
}

/**
 * The "Leave without saving?" prompt for a navigation held by
 * useUnsavedChangesGuard. Stay (focused first) and Esc keep the user on the
 * page; Leave lets the navigation through and the changes are lost.
 *
 *   const guard = useUnsavedChangesGuard(isDirty);
 *   <UnsavedChangesDialog blocker={guard.blocker} />
 */
export function UnsavedChangesDialog({ blocker }) {
  const isOpen = blocker?.state === 'blocked';

  // Closing the dialog any other way than Leave (Stay, Esc) means stay.
  function handleOpenChange(nextOpen) {
    if (!nextOpen && blocker?.state === 'blocked') blocker.reset();
  }

  // A plain button, not AlertDialogAction: an Action also fires
  // onOpenChange(false), which would reset the navigation it just let through.
  function leave() {
    if (blocker?.state === 'blocked') blocker.proceed();
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>Your changes will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>
          <Button type="button" variant="destructive" onClick={leave}>Leave</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

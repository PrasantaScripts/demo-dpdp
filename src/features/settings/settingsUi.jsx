import React from 'react';
import { Copy, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { toast } from '@/components/primitives/sonner.jsx';
import { cn } from '@/lib/utils.js';

// Small pieces shared by the Settings sections and My profile (Phase 4).
// Form controls stay native (<input>, <select>, <textarea>) so labels, the
// browser's own validation and keyboard behaviour work as before; they only
// take the design tokens (docs/DESIGN.md §2, §5: 36px fields, --input
// outlines, square corners).

/** Text inputs, selects and date fields. */
export const CONTROL_CLASS = cn(
  'h-9 w-full border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground'
);

/** A control whose value the server or the checks refused. */
export const INVALID_CONTROL_CLASS = 'border-critical focus-visible:ring-critical';

export const TEXTAREA_CLASS = cn(CONTROL_CLASS, 'h-auto min-h-[72px] py-2');

/**
 * Native select with room for the browser's arrow, for form fields only.
 * Table toolbars use the table's filter chips or the shadcn Select (review R-15).
 */
export const SELECT_CLASS = cn(CONTROL_CLASS, 'pr-8');

/** Native checkbox in the brand colour. Square by default in every browser. */
export const CHECKBOX_CLASS = 'mt-0.5 size-4 shrink-0 cursor-pointer accent-primary';

export function FieldLabel({ htmlFor, children, className }) {
  return (
    <label htmlFor={htmlFor} className={cn('mb-1.5 block text-sm font-medium text-foreground', className)}>
      {children}
    </label>
  );
}

/** Secondary text under a field. */
export function FieldHint({ children, className, tone }) {
  return (
    <p className={cn('mt-1.5 text-xs', tone === 'critical' ? 'text-critical' : tone === 'warning' ? 'text-warning' : 'text-muted-foreground', className)}>
      {children}
    </p>
  );
}

/** An error the server sent back for a form, said inside the form. */
export function FormError({ children, className }) {
  if (!children) return null;
  return (
    <div role="alert" className={cn('border border-critical/40 bg-critical-soft px-3 py-2 text-sm text-critical', className)}>
      {children}
    </div>
  );
}

/** "6 users" style count after a section description. */
export function CountNote({ children }) {
  return (
    <>
      <span aria-hidden="true" className="px-1.5 text-muted-foreground">·</span>
      <span className="tabular-nums">{children}</span>
    </>
  );
}

/**
 * The border and height cap around a DataTable inside a settings section, so
 * the table scrolls on its own with a sticky header instead of pushing the
 * page down. Short lists simply end where their rows end.
 */
export function TableFrame({ children, className, ...rest }) {
  return (
    <div className={cn('flex max-h-[calc(100dvh-232px)] min-h-[220px] min-w-0 flex-col border border-border', className)} {...rest}>
      {children}
    </div>
  );
}

/**
 * For a DialogContent whose body may be long: the title and the buttons stay
 * in view and only the DialogBody between them scrolls.
 */
export const SCROLLING_DIALOG_CLASS = 'grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden';

/** The scrolling middle of a dialog using SCROLLING_DIALOG_CLASS. */
export function DialogBody({ children, className }) {
  return (
    // The 4px inset keeps focus rings of full-width fields from being clipped.
    <div className={cn('-m-1 min-h-0 overflow-y-auto p-1', className)}>{children}</div>
  );
}

/**
 * At least the height of the settings content region (the viewport minus the
 * 56px header and SettingsLayout's 24px top and bottom padding), so a save bar
 * with `mt-auto` docks at the bottom of the region even on a short form.
 */
export const FILL_SETTINGS_REGION_CLASS = 'min-h-[calc(100dvh-104px)]';

/** Small inline action button inside a table row. */
export function RowButton({ children, className, ...props }) {
  return (
    <Button type="button" variant="outline" size="sm" className={cn('h-7 px-2 text-xs', className)} {...props}>
      {children}
    </Button>
  );
}

/** Copies text and says so with a toast; a refused clipboard says so too. */
export async function copyWithToast(text, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
    return true;
  } catch {
    toast.error('Could not copy. Select the text and copy it yourself.');
    return false;
  }
}

/**
 * A secret shown exactly once (API keys, webhook signing secrets): a warning,
 * the secret in mono and a Copy button.
 */
export function SecretReveal({ warning, secret }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2 border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{warning}</span>
      </div>
      <div className="break-all border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground">{secret}</div>
      <div>
        <Button type="button" variant="outline" onClick={() => copyWithToast(secret)}>
          <Copy aria-hidden="true" />
          Copy secret
        </Button>
      </div>
    </div>
  );
}

/** "a1b2c3d4…e5f6a7" for long ids; short ids stay as they are. */
export function shortId(id) {
  const text = String(id || '');
  return text.length > 16 ? `${text.slice(0, 8)}…${text.slice(-6)}` : text || '—';
}

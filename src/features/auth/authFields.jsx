import React, { useState } from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { MIN_PASSWORD_LENGTH, meetsLength, hasDigit } from '@/lib/passwordRules.js';
import { cn } from '@/lib/utils.js';
import { SIGN_IN_COPY } from '@/content/login.js';

// Form pieces for the sign-in, first-run setup and "Set your own password"
// pages (docs/DESIGN.md §9.1): outlined 36px fields with the label above,
// square corners, design tokens only. Inputs stay native so the browser's own
// validation, autofill and keyboard behaviour work as before.

export const FIELD_CLASS = cn(
  'h-9 w-full border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground'
);

/** A field the server or the checks refused. */
export const INVALID_FIELD_CLASS = 'border-critical focus-visible:ring-critical';

export function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-foreground">
      {children}
    </label>
  );
}

/** An error said inside the form, above its button. */
export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="border border-critical/40 bg-critical-soft px-3 py-2 text-sm text-critical">
      {children}
    </div>
  );
}

/** A confirmation carried over from the page before (e.g. after first-run setup). */
export function FormNotice({ children }) {
  if (!children) return null;
  return (
    <div role="status" className="border border-success/40 bg-success-soft px-3 py-2 text-sm text-success">
      {children}
    </div>
  );
}

/**
 * Tracks Caps Lock from the key events of one field. Browsers only report it
 * on keyboard and pointer events, so the hint appears with the first key
 * typed while it is on and goes away with the first key typed after it is off.
 */
export function useCapsLock() {
  const [capsLockOn, setCapsLockOn] = useState(false);
  function readCapsLock(event) {
    if (typeof event.getModifierState !== 'function') return;
    setCapsLockOn(event.getModifierState('CapsLock'));
  }
  return { capsLockOn, capsLockHandlers: { onKeyDown: readCapsLock, onKeyUp: readCapsLock } };
}

/**
 * A password input with a show / hide toggle. The toggle keeps one name
 * ("Show password") and reports its state through aria-pressed, so screen
 * readers hear "Show password, pressed" while the text is visible.
 *
 * `capsLockHintId`: when given, the Caps Lock hint is rendered under the
 * field with this id and linked through aria-describedby.
 */
export function PasswordField({
  id, name, value, onChange, visible, onToggle, invalid, autoComplete, required, capsLockHintId
}) {
  const { capsLockOn, capsLockHandlers } = useCapsLock();
  return (
    <>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required={required}
          autoComplete={autoComplete}
          aria-describedby={capsLockHintId && capsLockOn ? capsLockHintId : undefined}
          {...(capsLockHintId ? capsLockHandlers : {})}
          className={cn(FIELD_CLASS, 'pr-10', invalid && INVALID_FIELD_CLASS)}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label="Show password"
          aria-pressed={visible}
          className="state-layer absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
      {capsLockHintId && (
        // Always in the DOM so the live region announces the change.
        <p id={capsLockHintId} aria-live="polite" className="mt-1.5 min-h-4 text-xs text-warning">
          {capsLockOn ? SIGN_IN_COPY.capsLockOn : ''}
        </p>
      )}
    </>
  );
}

/** One rule: a muted square until met, then a success tick. */
function Requirement({ met, children }) {
  return (
    <li data-met={met ? 'true' : 'false'} className={cn('flex items-center gap-2 text-sm', met ? 'text-success' : 'text-muted-foreground')}>
      <span
        aria-hidden="true"
        className={cn('flex size-4 shrink-0 items-center justify-center border', met ? 'border-success bg-success text-card' : 'border-input bg-card')}
      >
        {met && <Check className="size-3" strokeWidth={3} />}
      </span>
      {children}
    </li>
  );
}

/**
 * The password rules, plus "Passwords match" when there is a confirm field
 * (pass confirm={undefined} to leave that line out). `stacked`: one rule per
 * line, for a narrow panel.
 */
export function PasswordChecklist({ password, confirm, stacked }) {
  const showMatch = confirm !== undefined;
  let columns = '';
  if (!stacked) columns = showMatch ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
  return (
    <ul className={cn('grid gap-1.5 border border-border bg-muted px-3 py-2.5', columns)}>
      <Requirement met={meetsLength(password)}>At least {MIN_PASSWORD_LENGTH} characters</Requirement>
      <Requirement met={hasDigit(password)}>Contains a number</Requirement>
      {showMatch && <Requirement met={confirm.length > 0 && confirm === password}>Passwords match</Requirement>}
    </ul>
  );
}

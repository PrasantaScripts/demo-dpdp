import React from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { MIN_PASSWORD_LENGTH, meetsLength, hasDigit } from '@/lib/passwordRules.js';
import { cn } from '@/lib/utils.js';
import { CONTROL_CLASS, INVALID_CONTROL_CLASS } from './settingsUi.jsx';

// Password input and the live rules checklist for My profile and Settings →
// Users & roles, on the design tokens.

/**
 * A password input with a show / hide button. `autoComplete` defaults to
 * "new-password" so browsers offer to save the new one.
 */
export function PasswordInput({ id, value, onChange, visible, onToggle, invalid, autoComplete = 'new-password', mono }) {
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className={cn(CONTROL_CLASS, 'pr-10', mono && visible && 'font-mono', invalid && INVALID_CONTROL_CLASS)}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="state-layer absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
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
 * (pass confirm={undefined} to leave that line out).
 */
export function PasswordChecklist({ password, confirm }) {
  const showMatch = confirm !== undefined;
  return (
    <ul className={cn('grid gap-1.5 border border-border bg-muted px-3 py-2.5', showMatch ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      <Requirement met={meetsLength(password)}>At least {MIN_PASSWORD_LENGTH} characters</Requirement>
      <Requirement met={hasDigit(password)}>Contains a number</Requirement>
      {showMatch && <Requirement met={confirm.length > 0 && confirm === password}>Passwords match</Requirement>}
    </ul>
  );
}

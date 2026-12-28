import React from 'react';
import { Check, Clock, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { cn } from '@/lib/utils';

// ① Design → ② Translate → ③ Approval → ④ Publish, each done (✓), waiting
// (clock), blocked (✕) or still to come (its number). The steps come from
// publishProgress.js. Shared with Notice design: the props and behaviour stay
// as they are.
const MARKER = {
  done: 'border-success bg-success text-primary-foreground',
  active: 'border-warning bg-warning-soft text-warning',
  blocked: 'border-critical bg-critical-soft text-critical',
  todo: 'border-input bg-card text-muted-foreground'
};

// The colour of the next-step sentence.
const MESSAGE_TONE = { muted: 'text-muted-foreground', warn: 'text-warning', ok: 'text-success', bad: 'text-critical' };

// What the step button says while its action runs (2026-11-18).
const WORKING_LABEL = {
  request: 'Sending…',
  approve: 'Approving…',
  publish: 'Publishing…',
  self_publish: 'Publishing…',
  translate: 'Translating…'
};

// The step button's words — or, while its action runs, a spinner and
// "Publishing…" (the button was silent for seconds before).
export function StepButtonLabel({ action, workingKind }) {
  if (!workingKind || workingKind !== action.kind) return action.label;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Loader2 size={13} className="animate-spin" aria-hidden="true" />
      {WORKING_LABEL[action.kind] || 'Working…'}
    </span>
  );
}

// One sentence on who acts next, and the one button for this person (from
// publishProgress). `children` go between the two, e.g. a Save draft button.
// onAction(kind) runs 'request' | 'approve' | 'publish' | 'translate'.
// workingKind: the action running now, if any — its button shows a spinner.
export function NextStep({ progress, onAction, disabled = false, disabledTitle = '', workingKind = null, children }) {
  const { message, action } = progress;
  const working = !!action && workingKind === action.kind;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <p className={cn('m-0 min-w-[240px] flex-1 text-sm', MESSAGE_TONE[message.tone])} data-testid="next-step">
        {message.text}
      </p>
      {children}
      {action && (
        <Button type="button" data-next-step-action=""
          disabled={disabled || !!action.disabled}
          aria-busy={working || undefined}
          title={disabled && disabledTitle ? disabledTitle : action.title || ''}
          onClick={() => onAction(action.kind)}>
          <StepButtonLabel action={action} workingKind={workingKind} />
        </Button>
      )}
    </div>
  );
}

export function PublishSteps({ steps }) {
  return (
    <ol className="m-0 grid grid-cols-4 border border-border bg-card px-2 py-3" aria-label="Steps to go live">
      {steps.map((step, index) => {
        const previousDone = index > 0 && steps[index - 1].state === 'done';
        return (
          <li key={step.key} data-step={step.key} data-state={step.state}
            className="relative flex list-none flex-col items-center px-1 text-center">
            {/* The line from the previous step, green once that step is done. */}
            {index > 0 && (
              <span aria-hidden="true"
                className={cn('absolute right-1/2 top-[11px] h-px w-full', previousDone ? 'bg-success' : 'bg-border')} />
            )}
            <span className={cn('relative z-10 grid size-6 place-items-center border text-xs font-medium tabular-nums', MARKER[step.state])}>
              {step.state === 'done' && <Check size={13} strokeWidth={2.5} aria-hidden="true" />}
              {step.state === 'active' && <Clock size={12} strokeWidth={2.5} aria-hidden="true" />}
              {step.state === 'blocked' && <X size={13} strokeWidth={2.5} aria-hidden="true" />}
              {step.state === 'todo' && index + 1}
            </span>
            <span className="mt-1.5 text-sm font-medium text-foreground">{step.title}</span>
            <span className={cn('text-xs', step.state === 'blocked' ? 'text-critical' : 'text-muted-foreground')}>{step.detail}</span>
          </li>
        );
      })}
    </ol>
  );
}

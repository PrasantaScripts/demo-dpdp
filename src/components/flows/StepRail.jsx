import React, { useRef } from 'react';
import { Check, X } from 'lucide-react';

import { cn } from '@/lib/utils';

// Steps of a multi-step flow (docs/DESIGN.md §8): done, current, error and
// to-do states. Every step is a button, so any step can be revisited.
//
// Usage:
//   <StepRail
//     steps={[
//       { id: 'basics', label: 'Basics', state: 'done' },
//       { id: 'purposes', label: 'Purposes & data', description: '3 purposes', state: 'current' },
//       { id: 'review', label: 'Review & publish', state: 'todo' }
//     ]}
//     currentId="purposes"
//     onSelect={(stepId) => setStep(stepId)}
//   />

const STATE_TEXT = {
  done: 'completed',
  current: 'current step',
  error: 'has errors',
  todo: 'not started'
};

function StepMarker({ visualState, number }) {
  const base = 'flex size-5 shrink-0 items-center justify-center text-xs font-medium tabular-nums';

  if (visualState === 'done') {
    return (
      // A bare success check, not an orange box: orange is kept for the primary
      // action and focus (DESIGN.md §2.3), and a box read as a checkbox (R-09).
      <span aria-hidden className={cn(base, 'text-success')} data-marker="done">
        <Check className="size-4" strokeWidth={2.5} />
      </span>
    );
  }
  if (visualState === 'error') {
    return (
      <span aria-hidden className={cn(base, 'bg-critical text-critical-on-solid')} data-marker="error">
        <X className="size-3.5" strokeWidth={2.5} />
      </span>
    );
  }
  if (visualState === 'current') {
    return (
      // Foreground number on the selected wash: orange text there was 4.1:1 (R-09).
      <span aria-hidden className={cn(base, 'border-2 border-primary text-foreground')} data-marker="current">
        {number}
      </span>
    );
  }
  return (
    <span aria-hidden className={cn(base, 'border border-input text-muted-foreground')} data-marker="todo">
      {number}
    </span>
  );
}

export function StepRail({ steps = [], currentId, onSelect, orientation = 'vertical', className }) {
  const buttonRefs = useRef([]);
  const isVertical = orientation !== 'horizontal';

  // Arrow keys move focus between the step buttons; Tab still works as usual.
  function moveFocus(fromIndex, offset) {
    const targetIndex = fromIndex + offset;
    if (targetIndex < 0 || targetIndex >= steps.length) return;
    const target = buttonRefs.current[targetIndex];
    if (target) target.focus();
  }

  function handleKeyDown(event, index) {
    const backKeys = isVertical ? ['ArrowUp'] : ['ArrowUp', 'ArrowLeft'];
    const forwardKeys = isVertical ? ['ArrowDown'] : ['ArrowDown', 'ArrowRight'];
    if (backKeys.includes(event.key)) {
      event.preventDefault();
      moveFocus(index, -1);
    } else if (forwardKeys.includes(event.key)) {
      event.preventDefault();
      moveFocus(index, 1);
    }
  }

  // Horizontal: one equal column per step, the marker row joined by lines and
  // the labels underneath. A narrow panel wraps a label inside its column, so
  // the steps never break onto a second row with a dangling line (R-17).
  const horizontalColumns = isVertical ? undefined : { gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` };

  return (
    <ol
      aria-label="Steps"
      className={cn(isVertical ? 'flex flex-col' : 'grid', className)}
      style={horizontalColumns}
      data-orientation={isVertical ? 'vertical' : 'horizontal'}
    >
      {steps.map((step, index) => {
        // The current step comes from currentId when given, else from the step's own state.
        const isCurrent = currentId !== undefined && currentId !== null
          ? step.id === currentId
          : step.state === 'current';

        // An error outranks "current" so a revisited broken step still shows its problem.
        let visualState = step.state || 'todo';
        if (visualState !== 'error' && isCurrent) visualState = 'current';
        if (visualState === 'current' && !isCurrent) visualState = 'todo';

        const isLast = index === steps.length - 1;
        const stepContent = (
          <>
            <StepMarker visualState={visualState} number={index + 1} />
            <span className="min-w-0 pt-px">
              <span className={cn('block text-sm', isCurrent ? 'font-medium text-foreground' : 'text-foreground', visualState === 'error' && 'text-critical')}>
                {step.label}
              </span>
              {step.description ? (
                <span className="block text-xs text-muted-foreground">{step.description}</span>
              ) : null}
              <span className="sr-only">{`, ${STATE_TEXT[visualState] || STATE_TEXT.todo}`}</span>
            </span>
          </>
        );
        const layoutClass = cn('flex w-full px-2 py-1.5 text-left', isVertical ? 'items-start gap-3' : 'flex-col items-start gap-1.5');

        return (
          <li key={step.id} className="relative flex min-w-0">
            {onSelect ? (
              <button
                type="button"
                ref={(element) => { buttonRefs.current[index] = element; }}
                onClick={() => onSelect(step.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                aria-current={isCurrent ? 'step' : undefined}
                data-state={visualState}
                className={cn('state-layer', layoutClass)}
              >
                {stepContent}
              </button>
            ) : (
              // Read-only progress (no onSelect): not a control, so no tab stop.
              <div aria-current={isCurrent ? 'step' : undefined} data-state={visualState} className={layoutClass}>
                {stepContent}
              </div>
            )}

            {/* Connector: from just under this marker to just above the next one. */}
            {!isLast && isVertical ? (
              <span aria-hidden className="pointer-events-none absolute -bottom-0.5 left-[17px] top-[30px] w-px bg-border" />
            ) : null}
            {/* Horizontal: from just right of this marker to just left of the next one. */}
            {!isLast && !isVertical ? (
              <span aria-hidden className="pointer-events-none absolute -right-1.5 left-[34px] top-4 h-px bg-border" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export default StepRail;

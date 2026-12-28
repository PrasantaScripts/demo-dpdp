import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Checkbox } from '@/components/primitives/checkbox.jsx';
import { cn } from '@/lib/utils.js';
import { HelpPageTitle } from './helpUi.jsx';
import { useGettingStarted } from './useGettingStarted.js';

/** A thin bar of the steps done so far: one segment per step, no gradient. */
function ProgressSegments({ steps }) {
  return (
    <div className="flex gap-1" aria-hidden="true">
      {steps.map((step) => (
        <span key={step.id} className={cn('h-1 flex-1', step.done ? 'bg-primary' : 'bg-muted')} />
      ))}
    </div>
  );
}

function StepNote({ step }) {
  if (step.source === 'data') return <span className="text-xs text-success">Done · found in your data</span>;
  if (step.source === 'manual') return <span className="text-xs text-muted-foreground">Ticked by you</span>;
  if (step.detect && step.detected === null) {
    return <span className="text-xs text-muted-foreground">Ticked for you once the desk has loaded this data, or tick it yourself</span>;
  }
  return null;
}

export function GettingStartedPage() {
  const { steps, doneCount, total, setTicked } = useGettingStarted();

  return (
    <div className="max-w-[720px]">
      <HelpPageTitle
        title="Getting started"
        description="Five steps from connecting your systems to answering requests. Steps the desk can see in your data are ticked for you; tick the others when they are done."
      />

      <div className="mb-4 grid gap-2">
        <p className="text-sm text-muted-foreground" role="status">
          <span className="font-medium tabular-nums text-foreground">{doneCount} of {total}</span> steps done
        </p>
        <ProgressSegments steps={steps} />
      </div>

      <ol className="divide-y divide-border border-y border-border" aria-label="Getting-started steps">
        {steps.map((step, index) => {
          const checkboxId = `getting-started-${step.id}`;
          return (
            <li key={step.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-4" data-step={step.id} data-done={step.done ? 'true' : 'false'}>
              <Checkbox
                id={checkboxId}
                className="mt-0.5 disabled:cursor-default disabled:opacity-100"
                checked={step.done}
                // A step the data shows as done cannot be unticked by hand; it
                // still shows at full strength, since it is done, not unavailable.
                disabled={step.source === 'data'}
                onCheckedChange={(checked) => setTicked(step.id, checked === true)}
              />
              <div className="grid gap-1">
                <label htmlFor={checkboxId} className="text-base font-medium text-foreground">
                  <span className="mr-2 font-mono text-xs text-muted-foreground" aria-hidden="true">{index + 1}</span>
                  {step.title}
                </label>
                <p className="text-sm text-muted-foreground">{step.description}</p>
                <StepNote step={step} />
              </div>
              <Link
                to={step.path}
                className="inline-flex h-8 items-center gap-1 px-2 text-sm text-primary state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {step.actionLabel}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

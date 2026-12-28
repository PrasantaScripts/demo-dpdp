import React from 'react';
import { CircleHelp } from 'lucide-react';
import { ChecklistRow } from '@/components/display/ChecklistRow.jsx';
import { formatClause } from '@/lib/formatClause.js';
import { checklistLine, checklistSummary } from './vendorRows.js';

// The vendor's contract checklist (SCREEN_SPECS §6): one row per clause with
// its DPDP reference. A clause can be in place (pass), missing (fail), weak
// (warn) or not evaluated yet (shown muted, neither a pass nor a fail).

function checkState(item) {
  if (item.ok) return 'pass';
  if (item.level === 'warn') return 'warn';
  if (item.level === 'info') return 'info';
  return 'fail';
}

/** Same layout as ChecklistRow, for a clause nobody has evaluated yet. */
function NotEvaluatedRow({ item }) {
  return (
    <div data-check-state="info" className="flex items-start gap-3 px-4 py-3">
      <CircleHelp className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-foreground">
          <span className="sr-only">Not evaluated: </span>
          <span>{item.text}</span>
        </span>
        {item.detail && <span className="text-sm text-muted-foreground">{item.detail}</span>}
      </div>
      {item.ref && <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatClause(item.ref)}</span>}
    </div>
  );
}

export function ContractChecklist({ checklist }) {
  const items = checklist || [];
  const summary = checklistSummary(items);
  return (
    <section aria-label="Contract checklist" className="border border-border bg-card">
      <header className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-3">
        <h3 className="text-balance text-sm font-medium text-foreground">Contract checklist</h3>
        <p className="text-sm tabular-nums text-muted-foreground">{checklistLine(summary)}</p>
      </header>
      <ul>
        {items.map((item, index) => {
          const state = checkState(item);
          return (
            <li key={`${index}-${item.text}`} className="border-b border-border last:border-b-0">
              {state === 'info' ? (
                <NotEvaluatedRow item={item} />
              ) : (
                <ChecklistRow state={state} label={<span>{item.text}</span>} detail={item.detail} reference={item.ref} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

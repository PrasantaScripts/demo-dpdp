import React from 'react';
import { Info } from 'lucide-react';
import { ChecklistRow, isClauseReference } from '@/components/display/ChecklistRow.jsx';
import { cn } from '@/lib/utils';

// A check's state for ChecklistRow: passed, a blocking failure, or a warning.
// An "information" result (rule N12, the S.5(2) dispatch reminder) is neither
// a pass nor a problem, so it gets its own quiet row below.
function stateOf(item) {
  if (item.ok) return 'pass';
  if (item.level === 'warn') return 'warn';
  if (item.level === 'info') return 'info';
  return 'fail';
}

function InfoRow({ item }) {
  const reference = item.ref;
  return (
    <div data-check-state="info" className="flex items-start gap-3 px-4 py-3">
      <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-foreground"><span className="sr-only">Information: </span>{item.text}</span>
        {item.detail && <span className="text-sm text-muted-foreground">{item.detail}</span>}
      </div>
      {reference && (
        <span className={cn('shrink-0 text-xs text-muted-foreground', isClauseReference(reference) && 'font-mono')}>{reference}</span>
      )}
    </div>
  );
}

/**
 * The Sections 5 and 6 checks of a notice, or the elements a purpose without
 * a notice lacks: one row per check with its clause reference.
 * items: [{ id?, ok, level?, text, detail?, ref? }]
 */
export function DesignChecklist({ items, label }) {
  return (
    <ul aria-label={label} className="border border-border bg-card">
      {items.map((item, index) => {
        const state = stateOf(item);
        return (
          <li key={item.id || `${index}-${item.text}`} className="border-b border-border last:border-b-0">
            {state === 'info'
              ? <InfoRow item={item} />
              : <ChecklistRow state={state} label={item.text} detail={item.detail} reference={item.ref} />}
          </li>
        );
      })}
    </ul>
  );
}

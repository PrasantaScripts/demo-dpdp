import React from 'react';
import { Check, TriangleAlert, X } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { cn } from '@/lib/utils';
import { formatClause } from '@/lib/formatClause.js';

const STATE_STYLE = {
  pass: { Icon: Check, colourClass: 'text-success', spokenState: 'Passed' },
  fail: { Icon: X, colourClass: 'text-critical', spokenState: 'Failed' },
  warn: { Icon: TriangleAlert, colourClass: 'text-warning', spokenState: 'Warning' }
};

// Only real legal references ("S.5(1)", "Rule 3", "Sec 8") are shown as
// clauses in mono. Lint rule names ("lint.name") and control IDs ("CTRL-001")
// are muted plain text, so they are not mistaken for a clause.
const CLAUSE_PATTERN = /^(S\.|Rule|Sec)/;

/** True when the reference is a DPDP clause or rule, not a lint or control ID. */
export function isClauseReference(reference) {
  return CLAUSE_PATTERN.test(String(reference ?? '').trim());
}

/**
 * One check result (docs/DESIGN.md §8): status icon in the tone colour,
 * label, muted detail, the clause reference right-aligned, and an optional
 * "How to fix" link button. The state is also spoken, so colour is never alone.
 *
 * @example <ChecklistRow state="fail" label="Notice names the Data Protection Officer" reference="S.5(1)" onFix={openGuide} />
 *
 * @param {object} props
 * @param {'pass'|'fail'|'warn'} props.state
 * @param {React.ReactNode} props.label
 * @param {React.ReactNode} [props.detail]
 * @param {string} [props.reference] clause ("S.5(1)") or other rule reference
 * @param {() => void} [props.onFix] shows the fix button when given
 * @param {string} [props.fixLabel='How to fix']
 * @param {string} [props.className]
 */
export function ChecklistRow({ state, label, detail, reference, onFix, fixLabel = 'How to fix', className }) {
  const style = STATE_STYLE[state] || STATE_STYLE.warn;
  const { Icon } = style;
  const shownReference = formatClause(reference);
  const hasReference = shownReference !== '';

  return (
    <div data-check-state={state} className={cn('flex items-start gap-3 px-4 py-3', className)}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', style.colourClass)} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-foreground">
          <span className="sr-only">{style.spokenState}: </span>
          {label}
        </span>
        {detail && <span className="text-sm text-muted-foreground">{detail}</span>}
        {onFix && (
          <span>
            <Button type="button" variant="link" size="sm" onClick={onFix}>{fixLabel}</Button>
          </span>
        )}
      </div>
      {hasReference && (
        <span
          data-reference-kind={isClauseReference(shownReference) ? 'clause' : 'rule'}
          className={cn('shrink-0 text-xs text-muted-foreground', isClauseReference(shownReference) && 'font-mono')}
        >
          {shownReference}
        </span>
      )}
    </div>
  );
}

/** "3 of 5 checks pass", with the singular for a single check. */
function passSummary(passedCount, totalCount) {
  if (totalCount === 1) return `${passedCount} of 1 check passes`;
  return `${passedCount} of ${totalCount} checks pass`;
}

/**
 * A bordered list of ChecklistRows with a header that counts passing checks.
 *
 * @param {object} props
 * @param {Array<{ id?: string, state: 'pass'|'fail'|'warn', label: React.ReactNode, detail?: React.ReactNode, reference?: string, onFix?: () => void, fixLabel?: string }>} props.items
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.summary] replaces the "{passed} of {total} checks pass" line
 * @param {string} [props.className]
 */
export function Checklist({ items, title, summary, className }) {
  const checks = items || [];
  let passedCount = 0;
  for (const check of checks) {
    if (check.state === 'pass') passedCount += 1;
  }

  return (
    <section className={cn('border border-border bg-card', className)}>
      <header className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-3">
        {title && <h3 className="text-sm font-medium text-foreground">{title}</h3>}
        <p className="text-sm tabular-nums text-muted-foreground">{summary ?? passSummary(passedCount, checks.length)}</p>
      </header>
      <ul>
        {checks.map((check, index) => {
          const { id, ...rowProps } = check;
          return (
            <li key={id ?? `${index}-${String(check.label)}`} className="border-b border-border last:border-b-0">
              <ChecklistRow {...rowProps} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

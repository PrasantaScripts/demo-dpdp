import React from 'react';
import { IdentifierText } from '@/components/display/IdentifierText.jsx';
import { Highlight } from '@/components/data-table';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatClause } from '@/lib/formatClause.js';

// One chapter of the register (SCREEN_SPECS §8): a header that sticks to the
// top of the scroll area with its coverage bar, then the chapter's clauses.

/** Read-only preview of a control, shown when hovering its ID. */
export function ControlPreview({ controlId, control }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="font-mono text-xs text-muted-foreground">{controlId} · {control.type}</span>
      <span className="font-medium text-foreground">{decodeDisplayText(control.name)}</span>
      {control.desc && <span className="text-pretty text-muted-foreground">{decodeDisplayText(control.desc)}</span>}
    </div>
  );
}

function ControlRefs({ controlIds, controls, search }) {
  if (controlIds.length === 0) return <span className="text-muted-foreground">n/a</span>;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-1">
      {controlIds.map((controlId) => {
        const control = controls[controlId];
        return (
          <IdentifierText
            key={controlId}
            value={controlId}
            hoverCard={control ? <ControlPreview controlId={controlId} control={control} /> : undefined}
            className={search && controlId.toLowerCase().includes(search) ? 'text-foreground' : undefined}
          />
        );
      })}
    </span>
  );
}

function CoverageBar({ pct }) {
  const width = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <span className="relative h-1 w-24 bg-muted" aria-hidden="true">
      <span className="absolute inset-y-0 left-0 bg-chart-1" style={{ width: `${width}%` }} />
    </span>
  );
}

function ClauseRow({ row, controls, search, onOpen }) {
  function handleKeyDown(event) {
    // Enter or Space on a control inside the row (a control ID's copy button)
    // belongs to that control: opening the clause here would also cancel the
    // button's own click.
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen(row);
    }
  }
  return (
    <tr tabIndex={0} onClick={() => onOpen(row)} onKeyDown={handleKeyDown} className="state-layer cursor-pointer align-top focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
      <td className="border-b border-border px-4 py-2.5 font-mono text-xs text-foreground md:px-6"><Highlight text={formatClause(row.clause)} query={search} /></td>
      <td className="border-b border-border py-2.5 pr-4">
        <span className="block text-sm font-medium text-foreground"><Highlight text={row.req} query={search} /></span>
        <span className="block text-pretty text-sm text-muted-foreground"><Highlight text={decodeDisplayText(row.desc)} query={search} /></span>
        {/* On a phone the Obligation column is hidden; its value sits here instead. */}
        <span className="mt-1 block text-xs text-muted-foreground md:hidden">{row.ob}</span>
      </td>
      <td className="hidden border-b border-border py-2.5 pr-4 text-sm text-muted-foreground md:table-cell">{row.ob}</td>
      <td className="border-b border-border py-2.5 pr-4 md:pr-6"><ControlRefs controlIds={row.controls || []} controls={controls} search={search} /></td>
    </tr>
  );
}

export function ChapterSection({ chapter, controls, search, onOpenClause }) {
  const headingId = `chapter-${chapter.key}`;
  return (
    <section aria-labelledby={headingId} data-chapter={chapter.key}>
      <div className="sticky top-0 z-10 flex h-11 items-center gap-4 border-b border-border bg-background px-4 md:px-6">
        <h2 id={headingId} className="min-w-0 truncate text-sm font-semibold text-foreground">{chapter.title}</h2>
        <span className="ml-auto flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">
          <span>{chapter.mapped} mapped</span>
          <CoverageBar pct={chapter.pct} />
        </span>
      </div>
      <table aria-labelledby={headingId} className="w-full table-fixed border-separate border-spacing-0 bg-card">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th scope="col" className="w-[84px] border-b border-border px-4 py-2 font-medium md:w-[120px] md:px-6">Clause</th>
            <th scope="col" className="border-b border-border py-2 pr-4 font-medium">Requirement</th>
            <th scope="col" className="hidden w-[120px] border-b border-border py-2 pr-4 font-medium md:table-cell">Obligation</th>
            <th scope="col" className="w-[112px] border-b border-border py-2 pr-4 font-medium md:w-[200px] md:pr-6">Controls</th>
          </tr>
        </thead>
        <tbody>
          {chapter.rows.map((row, index) => (
            <ClauseRow key={`${row.clause}-${index}`} row={row} controls={controls} search={search} onOpen={(clauseRow) => onOpenClause(chapter, clauseRow)} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

import React from 'react';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatClause } from '@/lib/formatClause.js';
import { chapterShortTitle, clauseSource } from './clauseFilters.js';

// The clause detail sheet (SCREEN_SPECS §8: "the existing detail sheet"),
// now the shared side sheet: requirement, details and mapped controls.

function SectionTitle({ children }) {
  return <h3 className="mb-2 text-balance text-sm font-medium text-muted-foreground">{children}</h3>;
}

function ControlCard({ controlId, control }) {
  return (
    <li className="border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-mono text-xs text-muted-foreground">{controlId}</span>
        <span className="text-sm font-medium text-foreground">{decodeDisplayText(control.name)}</span>
        {control.type && <span className="ml-auto text-xs text-muted-foreground">{control.type}</span>}
      </div>
      {control.desc && <p className="mt-2 text-pretty text-sm text-foreground">{decodeDisplayText(control.desc)}</p>}
      {control.evidence && <p className="mt-2 text-pretty text-xs text-muted-foreground">{decodeDisplayText(control.evidence)}</p>}
    </li>
  );
}

/**
 * @param {{ selection: { chapter: object, row: object } | null, controls: object, onClose: () => void }} props
 */
export function ClauseSheet({ selection, controls, onClose }) {
  const open = Boolean(selection);
  const chapter = selection?.chapter;
  const row = selection?.row;
  // A control ID with no entry in the library is skipped, as before.
  const mappedControls = [];
  for (const controlId of row?.controls || []) {
    if (controls[controlId]) mappedControls.push({ controlId, control: controls[controlId] });
  }

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <SheetContent>
        {row && (
          <>
            <SheetHeader>
              <SheetTitle>{`Clause ${formatClause(row.clause)} — ${row.req}`}</SheetTitle>
              <SheetDescription>{clauseSource(chapter)}</SheetDescription>
            </SheetHeader>
            <SheetBody>
              <div className="flex flex-col gap-6">
                <section>
                  <SectionTitle>Requirement</SectionTitle>
                  <p className="text-pretty text-base text-foreground">{decodeDisplayText(row.desc)}</p>
                </section>
                <section>
                  <SectionTitle>Details</SectionTitle>
                  <KeyValueList
                    showEmpty
                    items={[
                      { label: 'Chapter', value: chapterShortTitle(chapter) },
                      { label: 'Obligation on', value: row.ob },
                      { label: 'Max penalty', value: row.penalty }
                    ]}
                  />
                </section>
                <section>
                  <SectionTitle>{`Mapped controls (${(row.controls || []).length})`}</SectionTitle>
                  {(row.controls || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No controls mapped — institutional or out-of-scope clause.</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {mappedControls.map(({ controlId, control }) => <ControlCard key={controlId} controlId={controlId} control={control} />)}
                    </ul>
                  )}
                </section>
              </div>
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

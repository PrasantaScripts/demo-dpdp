import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { helpForPath } from '@/content/help/pages.js';
import { guideForPath } from '@/content/help/guides.js';
import { clauseHref, formatClause } from '@/lib/formatClause.js';

function Section({ title, children }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * "About this page": opened by the info (i) button in the page header. Ends
 * with "Open full guide" when the Help centre has a guide for the page.
 */
export function HelpSheet({ open, onOpenChange }) {
  const { pathname } = useLocation();
  const help = helpForPath(pathname);
  const guide = guideForPath(pathname);
  // Inside the Help centre the guides are one click away already.
  const guideHref = guide && !pathname.startsWith('/help') ? `/help/guides/${guide.id}` : null;
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" aria-describedby="page-help-purpose">
        <SheetHeader>
          <SheetTitle>About this page</SheetTitle>
          <SheetDescription id="page-help-purpose">{help ? help.title : 'Help'}</SheetDescription>
        </SheetHeader>
        <SheetBody className="grid content-start gap-6 text-base">
          {!help && <p className="text-muted-foreground">There is no guide for this page yet.</p>}
          {help && (
            <>
              <Section title="What this page is for">
                <p className="text-muted-foreground">{help.purpose}</p>
              </Section>
              <Section title="How to use it">
                <ol className="grid list-decimal gap-1.5 pl-5">
                  {help.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </Section>
              {help.clauses.length > 0 && (
                <Section title="DPDP clauses involved">
                  <ul className="flex flex-wrap gap-2">
                    {help.clauses.map((clause) => (
                      <li key={clause}>
                        <Link
                          to={clauseHref(clause)}
                          onClick={close}
                          className="inline-flex h-6 items-center border border-border px-1.5 font-mono text-xs text-foreground hover:bg-[var(--state-hover)]"
                        >
                          {formatClause(clause)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
              {help.terms.length > 0 && (
                <Section title="Key terms">
                  <dl className="grid gap-2">
                    {help.terms.map((entry) => (
                      <div key={entry.term}>
                        <dt className="font-medium">{entry.term}</dt>
                        <dd className="text-muted-foreground">{entry.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              )}
            </>
          )}
        </SheetBody>
        <SheetFooter className="justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link to="/help" onClick={close}>Help centre</Link>
          </Button>
          {guideHref && (
            <Button asChild variant="outline" size="sm">
              <Link to={guideHref} onClick={close}>Open full guide<ArrowRight aria-hidden="true" /></Link>
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

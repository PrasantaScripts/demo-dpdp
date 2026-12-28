import React from 'react';
import { Link } from 'react-router-dom';
import { CirclePlay } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { firstNameOf, greetingFor } from '@/lib/greeting.js';
import { ANALYSIS_RUNS_PATH } from './monitorLinks.js';
import { scriptLang } from './displayText.js';

const LINK_CLASS = 'text-foreground underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** Shown under the greeting while the application has no analysis run. */
function NoRunNote() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border border-border bg-card px-4 py-3 text-sm">
      <CirclePlay className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-pretty text-foreground">
        <span className="font-medium">No analysis run yet</span> for this application, so the analysis figures below are 0.{' '}
        The consent record vault already shows real consents.
      </p>
      <Button asChild variant="outline" size="sm">
        <Link to={ANALYSIS_RUNS_PATH}>How to push a run</Link>
      </Button>
    </div>
  );
}

/**
 * "Good morning, Asha" and one line of what needs attention, built only from
 * real data. Each part of that line opens the screen with those records.
 *
 * @param {{ userName?: string, summaryParts: Array<{ text: string, href: string }>, hasRun: boolean }} props
 */
export function MonitorGreeting({ userName, summaryParts, hasRun }) {
  const firstName = firstNameOf(userName);

  let summary = null;
  if (hasRun && summaryParts.length === 0) {
    summary = <p className="text-base text-muted-foreground">Nothing needs attention right now.</p>;
  } else if (hasRun) {
    summary = (
      <p className="text-base text-muted-foreground">
        {summaryParts.map((part, index) => (
          <React.Fragment key={part.text}>
            {index > 0 && <span aria-hidden="true"> · </span>}
            <Link to={part.href} className={LINK_CLASS}>{part.text}</Link>
          </React.Fragment>
        ))}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <p className="text-xl font-semibold text-foreground" data-greeting="">
          {greetingFor()}
          {firstName && (
            <>
              {', '}
              <span lang={scriptLang(firstName)}>{firstName}</span>
            </>
          )}
        </p>
        {summary}
      </div>
      {!hasRun && <NoRunNote />}
    </div>
  );
}

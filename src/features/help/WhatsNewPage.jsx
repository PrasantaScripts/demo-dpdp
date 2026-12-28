import React from 'react';
import { CHANGELOG } from '@/content/changelog.js';
import { formatExact } from '@/lib/relativeTime.js';
import { HelpPageTitle } from './helpUi.jsx';

/** "What's new": the bundled changelog, newest first. */
export function WhatsNewPage() {
  return (
    <div className="max-w-[720px]">
      <HelpPageTitle title="What's new" description="What changed in each release of DPDP Service Desk, newest first." />
      <ol className="grid gap-8">
        {CHANGELOG.map((entry) => (
          <li key={entry.version} className="grid gap-3 border-t border-border pt-4 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-6">
            <div className="grid content-start gap-0.5">
              <span className="font-mono text-sm text-foreground">v{entry.version}</span>
              <time dateTime={entry.date} className="text-sm text-muted-foreground">{formatExact(entry.date)}</time>
            </div>
            <div className="grid gap-2">
              <h3 className="text-base font-semibold text-foreground">{entry.title}</h3>
              <ul className="grid list-disc gap-1.5 pl-5 text-base text-foreground marker:text-muted-foreground">
                {entry.changes.map((change) => <li key={change}>{change}</li>)}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

import React from 'react';
import { ChevronRight } from 'lucide-react';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { MonitorPanel } from './MonitorPanel.jsx';

// Mitigations are written by people ("bcrypt", "rate limiting"): shown as given.
const asWritten = (text) => decodeDisplayText(text);

function RiskPair({ label, level }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <SeverityBadge severity={level} />
    </span>
  );
}

function DpiaActivity({ activity }) {
  return (
    <li className="flex flex-col gap-2 border-t border-border px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{formatIdentifierLabel(activity.activity)}</span>
        <RiskPair label="Inherent" level={activity.inherent} />
        <RiskPair label="Residual" level={activity.residual} />
        <span className="text-xs text-muted-foreground">
          Assessed <RelativeTime value={activity.last_assessed} />
        </span>
      </div>
      {activity.findings.length > 0 && (
        <ul className="flex flex-col gap-1">
          {activity.findings.map((finding) => (
            <li key={finding} className="flex items-start gap-2 text-sm text-foreground">
              <span aria-hidden="true" className="mt-[5px] size-2 shrink-0 bg-critical" />
              {decodeDisplayText(finding)}
            </li>
          ))}
        </ul>
      )}
      {activity.mitigations.length > 0 && <TagList items={activity.mitigations} format={asWritten} max={6} />}
    </li>
  );
}

/** One processing area: a native disclosure, so click, Enter and Space all toggle it. */
function DpiaGroup({ group }) {
  return (
    <details className="group border-t border-border first:border-t-0">
      <summary className="state-layer flex cursor-pointer list-none items-center gap-2 px-4 py-3 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">{decodeDisplayText(group.name)}</span>
          {group.line && <span className="block text-xs text-muted-foreground">{decodeDisplayText(group.line)}</span>}
        </span>
        <RiskPair label="Residual" level={group.residual} />
      </summary>
      <ul>
        {group.activities.map((activity) => <DpiaActivity key={activity.activity} activity={activity} />)}
      </ul>
    </details>
  );
}

/** DPIA residual risk by processing area, each expanding to its activities. */
export function DpiaPanel({ groups }) {
  return (
    <MonitorPanel title="DPIA — residual risk" hint="Application → processing area → activity" bodyClassName="-mx-4 -mb-4">
      {groups.length === 0 ? (
        <EmptyState className="px-4 pb-4 pt-1" title="No processing activities assessed yet." description="The DPIA appears after an analysis run assesses this application." />
      ) : (
        <div className="border-t border-border">
          {groups.map((group) => <DpiaGroup key={group.key} group={group} />)}
        </div>
      )}
    </MonitorPanel>
  );
}

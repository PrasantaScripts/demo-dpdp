import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { formatNumber } from '@/lib/formatNumber.js';
import { MonitorPanel } from './MonitorPanel.jsx';
import { needsAttention } from './metrics.js';
import { rootCauseLink } from './monitorLinks.js';
import { formatClause } from '@/lib/formatClause.js';

const ROW_CLASS = 'state-layer cursor-pointer border-t border-border outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

/** ↑ / ↓ move between rows, Enter or Space opens one (docs/SCREEN_SPECS.md §0.6). */
function handleRowKeyDown(event, violation, onOpen) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onOpen(violation);
    return;
  }
  const row = event.currentTarget;
  let target = null;
  if (event.key === 'ArrowDown') target = row.nextElementSibling;
  if (event.key === 'ArrowUp') target = row.previousElementSibling;
  if (target) {
    event.preventDefault();
    target.focus();
  }
}

function ViolationRow({ violation, onOpen }) {
  const title = decodeDisplayText(violation.title);
  const activity = formatIdentifierLabel(violation.activity);
  return (
    <tr
      tabIndex={0}
      className={ROW_CLASS}
      onClick={() => onOpen(violation)}
      onKeyDown={(event) => handleRowKeyDown(event, violation, onOpen)}
    >
      <td className="py-2 pl-4 pr-2 align-middle">
        <SeverityBadge severity={violation.severity} />
      </td>
      <td className="min-w-0 px-2 py-2 align-middle">
        <div className="truncate font-medium text-foreground" title={title}>{title}</div>
        <div className="truncate text-xs text-muted-foreground">
          <span className="font-mono">{violation.id}</span>
          {activity && <> · {activity}</>}
          {violation.app && <> · {violation.app}</>}
        </div>
      </td>
      <td className="truncate px-2 py-2 align-middle font-mono text-xs text-muted-foreground">
        {formatClause(violation.clause)}
      </td>
      <td className="hidden truncate py-2 pl-2 pr-4 align-middle text-sm text-muted-foreground sm:table-cell">
        <RelativeTime value={violation.detected_on} />
      </td>
    </tr>
  );
}

/**
 * "Needs attention": the ten most severe open violations, oldest first within
 * a severity. A row opens the violation sheet; "View all in Root cause" opens
 * the full list.
 */
export function NeedsAttentionPanel({ violations, onOpen }) {
  const rows = needsAttention(violations, 10);
  const shownNote = violations.length > rows.length ? `Showing the ${rows.length} most severe of ${formatNumber(violations.length)}` : null;

  return (
    <MonitorPanel
      title="Needs attention"
      hint={shownNote || 'Open violations from lineage-graph validation, most severe first'}
      bodyClassName="-mx-4 -mb-4"
      actions={(
        <>
          <span className="text-sm tabular-nums text-muted-foreground">{formatNumber(violations.length)} open</span>
          <Button asChild variant="ghost" size="sm">
            <Link to={rootCauseLink()}>
              View all in Root cause
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </>
      )}
    >
      {rows.length === 0 ? (
        <EmptyState
          className="px-4 pb-4 pt-1"
          title="No open violations."
          description="Lineage-graph validation found nothing to fix for this application."
        />
      ) : (
        <table className="w-full table-fixed text-sm" aria-label="Violations needing attention">
          <colgroup>
            <col className="w-[112px]" />
            <col />
            <col className="w-[88px]" />
            <col className="hidden w-[120px] sm:table-column" />
          </colgroup>
          <thead>
            <tr className="bg-muted/60 text-left text-xs text-muted-foreground">
              <th scope="col" className="h-8 pl-4 pr-2 font-medium">Severity</th>
              <th scope="col" className="h-8 px-2 font-medium">Violation</th>
              <th scope="col" className="h-8 px-2 font-medium">Clause</th>
              <th scope="col" className="hidden h-8 pl-2 pr-4 font-medium sm:table-cell">Detected</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((violation) => <ViolationRow key={violation.id} violation={violation} onOpen={onOpen} />)}
          </tbody>
        </table>
      )}
    </MonitorPanel>
  );
}

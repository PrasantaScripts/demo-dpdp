import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/primitives/button.jsx';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { RelativeTime } from '@/components/display/RelativeTime.jsx';
import { LineageGraph } from '@/components/flows/LineageGraph.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { rootCauseLink } from './monitorLinks.js';
import { formatClause } from '@/lib/formatClause.js';

function SectionLabel({ children }) {
  return <h3 className="mb-2 mt-6 text-sm font-medium text-muted-foreground first:mt-0">{children}</h3>;
}

function ViolationBody({ violation }) {
  const clause = formatClause(violation.clause);
  const pii = violation.pii || [];
  return (
    <>
      <SectionLabel>Finding</SectionLabel>
      <p className="text-pretty text-base text-foreground">{decodeDisplayText(violation.finding)}</p>

      <SectionLabel>Details</SectionLabel>
      <KeyValueList
        items={[
          { label: 'Application', value: violation.app },
          { label: 'Clause', value: clause, mono: true },
          { label: 'Activity', value: formatIdentifierLabel(violation.activity) },
          { label: 'Severity', value: <SeverityBadge severity={violation.severity} /> },
          { label: 'Detected', value: <RelativeTime value={violation.detected_on} /> }
        ]}
      />

      {pii.length > 0 && (
        <>
          <SectionLabel>PII in scope</SectionLabel>
          <TagList items={pii} max={8} />
        </>
      )}

      <SectionLabel>Lineage trace</SectionLabel>
      <LineageGraph trace={violation.trace} />
    </>
  );
}

/**
 * The violation detail sheet: finding, details, PII, the lineage trace, and
 * a way into Root cause searched for this violation's incidents. `violation` stays set
 * while the sheet closes, so its content does not vanish mid-animation.
 */
export function ViolationSheet({ violation, open, onOpenChange }) {
  const navigate = useNavigate();

  // Root cause is searched for the violation itself: each incident carries
  // the stable id of the violation it came from (`violation_ref`, one of the
  // incident search fields). The activity name matched no incident field.
  function openRootCause() {
    onOpenChange(false);
    navigate(rootCauseLink({ search: violation.ref || violation.id }));
  }

  return (
    <Sheet open={open && Boolean(violation)} onOpenChange={onOpenChange}>
      {/* Wider than the default 560px so the lineage graph stays legible. */}
      <SheetContent aria-describedby={undefined} className="sm:max-w-[720px]">
        {violation && (
          <>
            <SheetHeader>
              <p className="font-mono text-xs text-muted-foreground">
                {[violation.id, formatClause(violation.clause)].filter(Boolean).join(' · ')}
              </p>
              <SheetTitle className="line-clamp-3 text-balance break-words" title={decodeDisplayText(violation.title)}>
                {decodeDisplayText(violation.title)}
              </SheetTitle>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <SeverityBadge severity={violation.severity} />
                {violation.app && <span>{violation.app}</span>}
              </div>
            </SheetHeader>
            <SheetBody>
              <ViolationBody violation={violation} />
            </SheetBody>
            <SheetFooter>
              <Button onClick={openRootCause}>Open root-cause analysis</Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

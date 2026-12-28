import React from 'react';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { Badge } from '@/components/primitives/badge.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { ActivityTab, OverviewTab, PiiTab, RelatedTab } from './IncidentTabs.jsx';
import { LineageTab } from './IncidentLineageTab.jsx';
import { IncidentTriage } from './IncidentTriage.jsx';
import { IncidentAttachments } from './IncidentAttachments.jsx';

// The pinned detail of the selected incident (SCREEN_SPECS §3): header with
// the ID and clauses as the eyebrow, then Overview, Lineage, PII & principals,
// Activity and Related tabs. The incident is read-only; its triage (owner
// decision Q7) sits at the top of Overview and is set there by those allowed,
// with the incident's evidence and attachments (2026-12-02) under it.

const EYEBROW_CLAUSE_COUNT = 3;

function Eyebrow({ row }) {
  const clauses = row.clauseLabels.slice(0, EYEBROW_CLAUSE_COUNT);
  const hiddenCount = row.clauseLabels.length - clauses.length;
  return (
    <>
      <span>{row.id}</span>
      {clauses.length > 0 && <span> · {clauses.join(' · ')}</span>}
      {hiddenCount > 0 && <span> +{hiddenCount}</span>}
    </>
  );
}

function HeaderMeta({ row }) {
  return (
    <>
      <SeverityBadge severity={row.severity} />
      {row.issue && <Badge variant="outline">{row.issue}</Badge>}
      {row.status && <span className="text-sm text-muted-foreground">{decodeDisplayText(row.status)}</span>}
      {row.detectedLine && <span className="basis-full text-xs text-muted-foreground">{row.detectedLine}</span>}
    </>
  );
}

/**
 * @param {{
 *   row: Object, related: Array, onSelectIncident: (id: string) => void, onClose?: () => void,
 *   canTriage?: boolean, currentAppId?: string|null, onTriaged?: () => Promise<void>|void
 * }} props
 */
export function IncidentDetail({ row, related, onSelectIncident, onClose, canTriage = false, currentAppId = null, onTriaged }) {
  // How many lineages the tab can show: the L-… lineages, or the single trace when there are none.
  let lineageCount = row.lineageIds.length;
  if (lineageCount === 0 && (row.incident.trace || []).length > 0) lineageCount = 1;

  return (
    <DetailPanel
      eyebrow={<Eyebrow row={row} />}
      title={row.shortTitle}
      meta={<HeaderMeta row={row} />}
      onClose={onClose}
      tabs={[
        {
          value: 'overview',
          label: 'Overview',
          content: (
            <OverviewTab
              row={row}
              triage={(
                <>
                  <IncidentTriage row={row} canTriage={canTriage} currentAppId={currentAppId} onChanged={onTriaged} />
                  <IncidentAttachments key={row.id} row={row} canTriage={canTriage} currentAppId={currentAppId} />
                </>
              )}
            />
          )
        },
        // Counts only where they help choose a tab, so the five tabs fit a narrow panel.
        { value: 'lineage', label: 'Lineage', count: lineageCount > 1 ? lineageCount : null, content: <LineageTab row={row} /> },
        { value: 'pii', label: 'PII & principals', content: <PiiTab row={row} /> },
        { value: 'activity', label: 'Activity', content: <ActivityTab row={row} /> },
        { value: 'related', label: 'Related', count: related.length > 0 ? related.length : null, content: <RelatedTab related={related} onSelectIncident={onSelectIncident} /> }
      ]}
    />
  );
}

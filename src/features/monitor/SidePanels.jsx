// The smaller panels in Monitor's right column: DSAR SLA, vendors and
// contracts, and graph validation. The Consent record vault sits between the
// last two (ConsentVaultCard.jsx).
import React from 'react';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils.js';
import { DeskLink, MonitorPanel, PanelNote, StatGrid } from './MonitorPanel.jsx';
import { dsarDeskLink, vendorDeskLink } from './monitorLinks.js';
import { NOT_MEASURED } from './metrics.js';
import { vendorsNote } from './displayText.js';

const DSAR_FIGURES = ['Responded this quarter', 'Open now', 'Overdue'];

/**
 * DSAR SLA. /ui/monitor still sends seed figures here (D-10), so the panel
 * names what will be measured and shows none of them as fact.
 */
export function DsarSlaPanel() {
  return (
    <MonitorPanel
      title="DSAR SLA"
      hint="Requests answered inside the 90-day window"
      actions={<DeskLink to={dsarDeskLink()} label="Open DSAR desk" />}
    >
      <dl className="flex flex-col">
        {DSAR_FIGURES.map((label) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-b border-border py-1.5 first:pt-0">
            <dt className="text-sm text-foreground">{label}</dt>
            <dd className="text-sm text-muted-foreground">{NOT_MEASURED}</dd>
          </div>
        ))}
      </dl>
      <PanelNote>The DSAR desk does not report these figures yet. Its queue shows every request.</PanelNote>
    </MonitorPanel>
  );
}

/** Contract status of every third party: the lineage graph's processors and the vendors added by hand. */
export function VendorsPanel({ vendors }) {
  const missing = Number(vendors.missing || 0);
  return (
    <MonitorPanel
      title="Vendors & contracts"
      clause="S.8(2)"
      actions={(
        <DeskLink to={vendorDeskLink('missing')} label="Open vendor desk" count={missing} countLabel="Vendors with no contract" />
      )}
    >
      <StatGrid
        stats={[
          { label: 'Active', value: vendors.active, href: vendorDeskLink('active') },
          { label: 'In progress', value: vendors.in_progress, href: vendorDeskLink('in_progress') },
          { label: 'Expiring', value: vendors.expiring, href: vendorDeskLink('expiring') },
          { label: 'Missing', value: vendors.missing, href: vendorDeskLink('missing') }
        ]}
      />
      <PanelNote>{vendorsNote(vendors)}</PanelNote>
    </MonitorPanel>
  );
}

// Pass, review, fail: the series is a status, so it uses the status colours.
const VALIDATION_PARTS = [
  { key: 'pass', markerClass: 'bg-success' },
  { key: 'review', markerClass: 'bg-warning' },
  { key: 'fail', markerClass: 'bg-critical' }
];

/** One stacked bar of pass / review / fail, labelled "{pass}/{total}". */
function ValidationBar({ validation }) {
  const total = Number(validation.total || 0);
  return (
    <div role="img" aria-label={`${validation.pass}/${validation.total}`} className="flex h-2 w-full bg-muted">
      {total > 0 && VALIDATION_PARTS.map((part) => {
        const share = (Number(validation[part.key] || 0) / total) * 100;
        if (share <= 0) return null;
        return <span key={part.key} className={cn('h-full', part.markerClass)} style={{ width: `${share}%` }} />;
      })}
    </div>
  );
}

/** Automated checks on the lineage graph: how many pass, need review or fail. */
export function GraphValidationPanel({ validation }) {
  const legend = validation.legend || [];
  return (
    <MonitorPanel title="Graph validation" hint={`${validation.total} automated checks`}>
      <div className="flex flex-col gap-3">
        <p className="flex items-baseline gap-1.5">
          <span className="text-xl font-medium tabular-nums text-foreground">
            {formatNumber(validation.pass)}/{formatNumber(validation.total)}
          </span>
          <span className="text-sm text-muted-foreground">pass</span>
        </p>
        <ValidationBar validation={validation} />
        <ul className="flex flex-col gap-1.5 text-sm text-foreground">
          {legend.map((entry, index) => (
            <li key={entry.label} className="flex items-start gap-2">
              <span aria-hidden="true" className={cn('mt-[5px] size-2 shrink-0', VALIDATION_PARTS[index]?.markerClass || 'bg-muted-foreground')} />
              <span>{decodeDisplayText(entry.label)}</span>
            </li>
          ))}
        </ul>
      </div>
    </MonitorPanel>
  );
}

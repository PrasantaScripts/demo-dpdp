import React from 'react';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { IdentifierText } from '@/components/display/IdentifierText.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { SeverityBadge } from '@/components/display/SeverityBadge.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { cn } from '@/lib/utils.js';
import { clauseHref } from '@/lib/formatClause.js';

// The bodies of the incident detail tabs (SCREEN_SPECS §3).

function SectionTitle({ children }) {
  return <h3 className="mb-3 text-balance text-base font-semibold text-foreground">{children}</h3>;
}

function ClauseLinks({ labels }) {
  if (labels.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {labels.map((label) => <IdentifierText key={label} value={label} href={clauseHref(label)} />)}
    </span>
  );
}

function CauseAnalysis({ steps }) {
  if (steps.length === 0) return null;
  return (
    <section className="mt-6">
      <SectionTitle>Cause analysis</SectionTitle>
      <ol className="border-t border-border">
        {steps.map((step, index) => (
          <li key={`${index}-${step.k}`} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 border-b border-border py-2.5">
            <span className={cn('font-mono text-xs leading-5', step.root ? 'font-medium text-critical' : 'text-muted-foreground')}>{step.k}</span>
            <span className="text-pretty text-sm text-foreground">
              {step.root && <span className="font-medium text-critical">Root cause — </span>}
              {decodeDisplayText(step.v)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** `triage`: the incident's triage section (IncidentTriage), shown first. */
export function OverviewTab({ row, triage = null }) {
  const { incident } = row;
  return (
    <>
      {triage}
      {row.title !== row.shortTitle && <p className="mb-4 text-sm text-muted-foreground">{row.title}</p>}
      <KeyValueList
        items={[
          { label: 'Clauses engaged', value: row.clauseLabels.length > 0 ? <ClauseLinks labels={row.clauseLabels} /> : null },
          { label: 'Principals affected', value: decodeDisplayText(incident.principals) },
          { label: 'PII involved', value: <TagList items={row.piiTypes} max={6} /> },
          { label: 'Application', value: row.application }
        ]}
      />
      <CauseAnalysis steps={incident.analysis || []} />
    </>
  );
}

export function PiiTab({ row }) {
  const { incident } = row;
  return (
    <KeyValueList
      showEmpty
      items={[
        { label: 'Principals affected', value: decodeDisplayText(incident.principals) },
        { label: `PII types (${row.piiTypes.length})`, value: <TagList items={row.piiTypes} max={40} /> },
        { label: 'Data stores and sinks', value: row.dataStores.length > 0 ? <TagList items={row.dataStores} mono max={20} format={(store) => store} /> : null }
      ]}
    />
  );
}

export function ActivityTab({ row }) {
  const plan = row.incident.plan || [];
  const codePaths = row.incident.code_paths || [];
  return (
    <>
      <SectionTitle>Remediation plan</SectionTitle>
      {plan.length === 0 ? (
        <p className="text-sm text-muted-foreground">No remediation steps recorded.</p>
      ) : (
        // A list rather than a four-column table: actions are long sentences
        // and the detail panel is narrow.
        <ol aria-label="Remediation plan" className="border-t border-border">
          {plan.map((step, index) => (
            <li key={`${index}-${step.action}`} className="border-b border-border py-3">
              <p className="text-pretty text-sm text-foreground">{decodeDisplayText(step.action)}</p>
              <dl className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <dt className="text-muted-foreground">Control</dt>
                  <dd className="break-all font-mono text-foreground">{step.control}</dd>
                </div>
                {step.owner && (
                  <div className="flex items-baseline gap-1.5">
                    <dt className="text-muted-foreground">Owner</dt>
                    <dd className="text-foreground">{step.owner}</dd>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <dt className="sr-only">Status</dt>
                  <dd><StatusBadge status={step.status} /></dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      )}
      {codePaths.length > 0 && (
        <section className="mt-6">
          <SectionTitle>Code paths</SectionTitle>
          <ul className="flex flex-col gap-1">
            {codePaths.map((path) => <li key={path} className="break-all font-mono text-xs text-muted-foreground">{path}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}

export function RelatedTab({ related, onSelectIncident }) {
  if (related.length === 0) {
    return <p className="text-sm text-muted-foreground">No other incident shares a data store or lineage with this one.</p>;
  }
  return (
    <ul className="border-t border-border">
      {related.map(({ row, sharedStores, sharedLineages }) => (
        <li key={row.id} className="border-b border-border">
          <button
            type="button"
            onClick={() => onSelectIncident(row.id)}
            className="state-layer flex w-full flex-col gap-1 px-2 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">{row.id}</span>
              <SeverityBadge severity={row.severity} />
            </span>
            <span className="text-sm text-foreground">{row.shortTitle}</span>
            <span className="break-all text-xs text-muted-foreground">
              Shares {[...sharedStores, ...sharedLineages].join(', ')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

import React from 'react';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { IdentifierText } from '@/components/display/IdentifierText.jsx';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { clauseHref, formatClause } from '@/lib/formatClause.js';
import { NOTICE_GAP_HINT, NoticeBadge, STORES_GAP_HINT, StoresCell, TRANSFER_CHECK_HINT, TransferBadge } from './ropaColumns.jsx';
import { formatExact } from '@/lib/relativeTime.js';

// One record of processing, pinned beside the register (SCREEN_SPECS §9),
// in sections. RoPA IDs are positional, so a link to one may not survive the
// next analysis run (REDESIGN_NOTES §11, data question 3).

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-2 text-balance text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function ClauseLinks({ clauses }) {
  const labels = [];
  for (const clause of clauses || []) {
    const label = formatClause(clause);
    if (label && !labels.includes(label)) labels.push(label);
  }
  if (labels.length === 0) return <span className="text-sm text-muted-foreground">None</span>;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {labels.map((label) => <IdentifierText key={label} value={label} href={clauseHref(label)} />)}
    </span>
  );
}

export function RecordDetail({ row, onClose }) {
  const { record } = row;
  return (
    <DetailPanel
      eyebrow={<span>{row.id} · Record of processing activity · S.8 / Rule 13</span>}
      title={row.activityLabel}
      meta={(
        <>
          <span className="basis-full font-mono text-xs text-muted-foreground">{row.activity}</span>
          <TransferBadge transfer={row.transfer} plain />
          <NoticeBadge noticeGap={row.noticeGap} plain />
        </>
      )}
      onClose={onClose}
    >
      <div className="flex flex-col gap-6">
        <Section title="Purpose of processing">
          <p className="text-pretty text-base text-foreground">{decodeDisplayText(record.purpose) || '—'}</p>
        </Section>
        <Section title="Record">
          <KeyValueList
            showEmpty
            items={[
              { label: 'Application', value: row.application },
              { label: 'Legal basis', value: row.legalBasis },
              // In the detail the gap is explained in place, not in a tooltip: the
              // sheet's first focus would open the tooltip and it would take the Escape.
              { label: 'Datastores', value: <StoresCell row={row} plain />, hint: row.storesMissing ? STORES_GAP_HINT : null },
              { label: 'Notice', value: <NoticeBadge noticeGap={row.noticeGap} plain />, hint: row.noticeGap ? NOTICE_GAP_HINT : null },
              { label: "Children's data", value: record.children, hint: (record.children_flags || []).join('; ') || null },
              { label: 'Registered', value: formatExact(record.registered) || record.registered },
              { label: 'Source', value: record.source }
            ]}
          />
        </Section>
        <Section title={`PII categories (${row.pii.length})`}>
          <TagList items={row.pii} max={30} />
        </Section>
        <Section title="DPDP clauses engaged">
          <ClauseLinks clauses={record.clauses} />
        </Section>
        <Section title="Recipients & transfers">
          <p className="text-pretty text-base text-foreground">{decodeDisplayText(record.recipients)}</p>
          {row.transfer === 'verification-needed' && (
            <p className="mt-1 text-pretty text-xs text-muted-foreground">{TRANSFER_CHECK_HINT}</p>
          )}
        </Section>
      </div>
    </DetailPanel>
  );
}

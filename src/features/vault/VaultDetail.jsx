import React, { useEffect, useState } from 'react';
import { Button } from '@/components/primitives/button.jsx';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { KeyValueList } from '@/components/display/KeyValueList.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { LoadingBlock } from '@/components/display/EmptyState.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { formatNumber } from '@/lib/formatNumber.js';
import * as consentApi from '@/api/consent.api.js';
import { RecordsTable } from '@/features/monitor/VaultTables.jsx';
import { PEOPLE_PAGE_SIZE, drillTotal, pageRangeText } from './vaultRows.js';

// The selected purpose or PII type, pinned beside the register
// (docs/SCREEN_SPECS.md §16): its facts, then the people behind it, read from
// the drill-down endpoint 50 at a time.

function SectionTitle({ children }) {
  return <h3 className="mb-2 text-balance text-sm font-medium text-muted-foreground">{children}</h3>;
}

/** Reads one page of the people behind `row`. */
function readPeople(row, applicationId, offset) {
  const params = { limit: PEOPLE_PAGE_SIZE, offset };
  if (applicationId) params.application_id = String(applicationId);
  if (row.kind === 'pii') return consentApi.piiPrincipals(row.piiType, params);
  return consentApi.purposePrincipals(row.purposeKey, params);
}

function Pager({ offset, shown, total, onPage }) {
  const hasPrevious = offset > 0;
  const hasNext = offset + shown < total;
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <span className="text-sm tabular-nums text-muted-foreground">{pageRangeText({ offset, shown, total })}</span>
      {total > PEOPLE_PAGE_SIZE && (
        <span className="flex gap-2">
          <Button variant="outline" size="sm" disabled={!hasPrevious} onClick={() => onPage(Math.max(0, offset - PEOPLE_PAGE_SIZE))}>Previous</Button>
          <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => onPage(offset + PEOPLE_PAGE_SIZE)}>Next</Button>
        </span>
      )}
    </div>
  );
}

/**
 * @param {{
 *   row: Object,                 a purpose or PII row from vaultRows.js
 *   applicationId: string|null,  the shell's application (null: all of them)
 *   applicationName: string|null,
 *   reloadKey: number,           changes when a recorded decision makes the list stale
 *   onOpenPerson: (record: Object) => void
 * }} props
 */
export function VaultDetail({ row, applicationId, applicationName, reloadKey, onOpenPerson }) {
  const [offset, setOffset] = useState(0);
  // { status: 'loading'|'ready'|'error', drill }
  const [people, setPeople] = useState({ status: 'loading', drill: null });
  const [attempt, setAttempt] = useState(0);

  // The page mounts this with a key per row and application, so another
  // purpose or PII type always starts on its first page.
  useEffect(() => {
    let cancelled = false;
    setPeople((current) => ({ status: 'loading', drill: current.drill }));
    readPeople(row, applicationId, offset)
      .then((drill) => {
        if (!cancelled) setPeople({ status: 'ready', drill: { kind: row.kind, ...drill } });
      })
      .catch((error) => {
        console.warn('[consent vault] people read failed:', error?.message || error);
        if (!cancelled) setPeople({ status: 'error', drill: null });
      });
    return () => { cancelled = true; };
  }, [row.kind, row.id, applicationId, offset, reloadKey, attempt]);

  const isPii = row.kind === 'pii';
  const title = isPii ? formatIdentifierLabel(row.piiType) : row.title;
  const drill = people.drill;
  const rows = drill?.principals || [];
  const purposesInDrill = new Set(rows.map((record) => record.purpose_key));

  const facts = isPii
    ? [
      { label: 'Identifier', value: row.piiType, mono: true },
      { label: 'Category', value: row.category },
      { label: 'Collected by', value: <TagList items={row.collectedBy} max={8} format={(text) => text} /> },
      { label: 'Application', value: applicationName || 'All applications' }
    ]
    : [
      { label: 'Retention', value: row.retention },
      { label: 'PII collected', value: <TagList items={row.piiTypes} max={12} emptyLabel="No PII types recorded" /> },
      { label: 'Application', value: applicationName || 'All applications' }
    ];

  return (
    <DetailPanel
      eyebrow={<span>{isPii ? 'PII type' : row.purposeKey}</span>}
      title={title}
      meta={(
        <>
          <ToneBadge tone="success" label={`${formatNumber(row.accepted)} accepted`} />
          {!isPii && row.withdrawn > 0 && <ToneBadge tone="critical" label={`${formatNumber(row.withdrawn)} withdrawn`} />}
        </>
      )}
    >
      <div className="flex flex-col gap-6">
        <KeyValueList items={facts} />
        <section>
          <SectionTitle>{isPii ? 'People whose consent covers it' : 'People who answered'}</SectionTitle>
          {people.status === 'loading' && !drill && <LoadingBlock lines={4} />}
          {people.status === 'error' && (
            <div role="alert" className="flex flex-col items-start gap-2">
              <p className="text-sm text-critical">The people behind this could not be read.</p>
              <Button variant="outline" size="sm" onClick={() => setAttempt((count) => count + 1)}>Retry</Button>
            </div>
          )}
          {drill && people.status !== 'error' && (
            <div aria-busy={people.status === 'loading'} className={people.status === 'loading' ? 'opacity-60' : undefined}>
              <RecordsTable
                rows={rows}
                showPurpose={isPii && purposesInDrill.size > 1}
                onOpen={onOpenPerson}
                ariaLabel={`People behind ${title}`}
              />
              <Pager offset={offset} shown={rows.length} total={drillTotal(drill)} onPage={setOffset} />
            </div>
          )}
        </section>
      </div>
    </DetailPanel>
  );
}

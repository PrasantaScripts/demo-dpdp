// Consent vault (/vault, docs/SCREEN_SPECS.md §16): the record of consent on
// its own screen, for people who work on consent and nothing else. Monitor
// keeps its vault card as a summary that links here.
//
// It is a desk like the others: figures across the top, then the register
// (by purpose, or by PII type) with the selected row's people pinned beside
// it. A person opens in a side sheet with their history, their receipt and,
// for people with "Record consent", a way to record a decision taken away
// from a screen (ui_spec.md §3).
//
// Reads: GET /consent/summary, /consent/purposes/:key/principals,
// /consent/pii/:code/principals, /consent/principals/search,
// /consent/principals/:id/history, /consent/principals/:id/receipt.
// Writes: POST /consent/admin-event. The application is the shell's.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DataTable, SegmentedViews } from '@/components/data-table';
import { ScreenLayout, PageHeader, PageBody } from '@/components/layout/PageHeader.jsx';
import { ListDetailLayout } from '@/components/layout/ListDetailLayout.jsx';
import { EmptyState, LoadingRows } from '@/components/display/EmptyState.jsx';
import { Skeleton } from '@/components/primitives/skeleton.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { usePageMeta } from '@/hooks/usePageMeta.js';
import { hasPermission } from '@/lib/permissions.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';
import * as consentApi from '@/api/consent.api.js';
import { SecondaryMetrics } from '@/features/monitor/MonitorMetrics.jsx';
import { SearchResultsSheet } from '@/features/monitor/VaultSheets.jsx';
import { pluralise } from '@/features/monitor/displayText.js';
import { toPurposeRows, toPiiRows, vaultFigures } from './vaultRows.js';
import { buildPurposeColumns, buildPiiColumns, PURPOSE_SEARCH_FIELDS, PII_SEARCH_FIELDS } from './vaultColumns.jsx';
import { VaultDetail } from './VaultDetail.jsx';
import { PersonSheet } from './PersonSheet.jsx';

// The two registers, chosen with ?by= (purpose is the default and is left out of the URL).
const MODES = [
  { id: 'purpose', label: 'By purpose' },
  { id: 'pii', label: 'By PII type' }
];

/** The four figures, in the shape Monitor's compact strip draws. */
function figureMetrics(summary) {
  const figures = vaultFigures(summary);
  const rate = figures.withdrawalRate === null ? null : figures.withdrawalRate.toLocaleString('en-IN', { maximumFractionDigits: 1 });
  return [
    { key: 'consents', label: 'Active consents', value: figures.active, note: 'Person and purpose pairs accepted now' },
    { key: 'withdrawals', label: 'Withdrawals', value: figures.withdrawn, note: 'Consents taken back' },
    { key: 'rate', label: 'Withdrawal rate', value: rate, unit: '%', note: 'Of every answer given' },
    {
      key: 'purposes', label: 'Purposes', value: figures.purposes,
      note: `${figures.piiTypes} PII ${pluralise(figures.piiTypes, 'type')}`
    }
  ];
}

/** Until the summary answers: the figures strip and the register, as skeletons. */
function VaultLoading() {
  return (
    <div className="flex flex-col gap-4 p-6" data-vault-loading="">
      <Skeleton className="h-[76px]" />
      <LoadingRows rows={6} columns={4} />
    </div>
  );
}

/** The principal search in the page header. Under two characters there is nothing worth asking for. */
function VaultSearch({ onResults }) {
  const [query, setQuery] = useState('');

  async function submit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) { onResults(trimmed, []); return; }
    const found = await consentApi.principalSearch(trimmed).catch((error) => {
      console.warn('[consent vault] search failed:', error?.message || error);
      return [];
    });
    onResults(trimmed, found);
  }

  return (
    <form role="search" aria-label="Search the vault" className="flex items-center gap-2" onSubmit={submit}>
      <div className="relative w-64 min-w-0 max-w-full">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a principal by name, email or ID…"
          aria-label="Find a principal by name, email or ID"
          className="h-8 pl-8 text-sm"
        />
      </div>
      <Button type="submit" variant="outline" size="sm">Search</Button>
    </form>
  );
}

export function VaultPage() {
  const currentAppId = useSelector((state) => state.session?.currentAppId);
  const appList = useSelector((state) => state.session?.appList) || [];
  const canRecord = useSelector((state) => hasPermission(state.auth?.user, 'consent_record'));
  const applicationName = appList.find((app) => String(app.id) === String(currentAppId))?.name || null;
  usePageMeta({ title: 'Consent vault', crumb: `Every consent as it stands · ${applicationName || 'All applications'}` });

  // { status: 'loading'|'ready'|'error', summary }
  const [vault, setVault] = useState({ status: 'loading', summary: null });
  // Bumped after a recorded decision, so the open purpose's people are read again.
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [searchResults, setSearchResults] = useState(null);
  const [person, setPerson] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('by') === 'pii' ? 'pii' : 'purpose';
  // Only a row picked by the person (or a ?sel= link) opens the sheet on narrow screens.
  const [pickedKey, setPickedKey] = useState(() => searchParams.get('sel'));

  // The latest read wins: an application switch mid-read must not show the old one.
  const readCount = useRef(0);
  const readSummary = useCallback(({ quiet = false } = {}) => {
    readCount.current += 1;
    const thisRead = readCount.current;
    // A quiet read (after a recorded decision) keeps the page on screen while it runs.
    if (!quiet) setVault({ status: 'loading', summary: null });
    const params = currentAppId ? { application_id: String(currentAppId) } : undefined;
    return consentApi.consentSummary(params)
      .then((summary) => {
        if (thisRead === readCount.current) setVault({ status: 'ready', summary });
      })
      .catch((error) => {
        console.warn('[consent vault] summary read failed:', error?.message || error);
        if (thisRead === readCount.current && !quiet) setVault({ status: 'error', summary: null });
      });
  }, [currentAppId]);

  useEffect(() => { readSummary(); }, [readSummary]);

  const purposeRows = useMemo(() => toPurposeRows(vault.summary), [vault.summary]);
  const piiRows = useMemo(() => toPiiRows(vault.summary), [vault.summary]);
  const purposeColumns = useMemo(() => buildPurposeColumns(purposeRows), [purposeRows]);
  const piiColumns = useMemo(() => buildPiiColumns(piiRows), [piiRows]);

  const rows = mode === 'pii' ? piiRows : purposeRows;
  // The detail always shows a row of the current register: the picked one if it is there, else the first.
  const selectedRow = rows.find((row) => row.id === pickedKey) || rows[0] || null;

  function changeMode(nextMode) {
    if (nextMode === mode) return;
    // The other register has its own rows: its search, sort and selection start fresh.
    setSearchParams(nextMode === 'pii' ? { by: 'pii' } : {}, { replace: true });
    setPickedKey(null);
  }

  function openPerson(record) {
    setPerson({
      principal_id: record.principal_id || record.id,
      name: record.name,
      masked_email: record.masked_email,
      external_user_id: record.external_user_id
    });
  }

  function openSearchMatch(match) {
    setSearchResults(null);
    openPerson(match);
  }

  async function decisionRecorded() {
    setDetailReloadKey((count) => count + 1);
    await readSummary({ quiet: true });
  }

  const modeSwitch = (
    <SegmentedViews
      views={MODES}
      counts={{ purpose: purposeRows.length, pii: piiRows.length }}
      value={mode}
      onChange={changeMode}
    />
  );

  const header = (
    <PageHeader actions={<VaultSearch onResults={(query, found) => setSearchResults({ query, found })} />}>
      {vault.status === 'ready' && purposeRows.length > 0 && modeSwitch}
      <p className="min-w-0 text-pretty text-sm text-muted-foreground">
        Immutable ledger of consent for <span className="font-medium text-foreground">{applicationName || 'all applications'}</span>. Select a row for the people behind it.
      </p>
    </PageHeader>
  );

  let body;
  if (vault.status === 'loading') {
    body = <VaultLoading />;
  } else if (vault.status === 'error') {
    body = (
      <EmptyState
        variant="error"
        title={loadFailedTitle('the consent vault')}
        description="The consent vault could not be read."
        action={{ label: 'Retry', onClick: () => readSummary() }}
        className="m-6"
      />
    );
  } else if (purposeRows.length === 0) {
    body = (
      <EmptyState
        title="No consents in the vault yet"
        description={`Consents appear here as soon as people answer a published consent screen in ${applicationName || 'your applications'}.`}
        action={{ label: 'Open consent manager', href: '/consent' }}
        secondaryAction={{ label: 'SDK guide', href: '/settings/sdk-guide' }}
        className="m-6"
      />
    );
  } else {
    const detail = selectedRow ? (
      <VaultDetail
        key={`${selectedRow.kind}:${selectedRow.id}:${currentAppId || 'all'}`}
        row={selectedRow}
        applicationId={currentAppId || null}
        applicationName={applicationName}
        reloadKey={detailReloadKey}
        onOpenPerson={openPerson}
      />
    ) : (
      <EmptyState variant="no-results" title="Nothing in this view" description="Clear the search to see every row." className="m-6" />
    );

    body = (
      <>
        <div className="shrink-0 border-b border-border px-4 py-3 md:px-6">
          <SecondaryMetrics metrics={figureMetrics(vault.summary)} />
        </div>
        <ListDetailLayout
          storageKey="vault"
          defaultDetailSize={46}
          list={(
            <DataTable
              // One table per register, so each keeps its own column layout and preferences.
              key={mode}
              id={mode === 'pii' ? 'vault.pii' : 'vault.purposes'}
              ariaLabel={mode === 'pii' ? 'Consent by PII type' : 'Consent by purpose'}
              columns={mode === 'pii' ? piiColumns : purposeColumns}
              data={rows}
              getRowId={(row) => row.id}
              searchFields={mode === 'pii' ? PII_SEARCH_FIELDS : PURPOSE_SEARCH_FIELDS}
              searchPlaceholder={mode === 'pii' ? 'Search PII type, category or purpose' : 'Search purpose or key'}
              selectedId={selectedRow ? selectedRow.id : null}
              onSelect={(row) => setPickedKey(row.id)}
              className="min-h-0 flex-1"
            />
          )}
          detail={detail}
          detailOpen={Boolean(pickedKey) && Boolean(selectedRow)}
          onDetailOpenChange={(open) => { if (!open) setPickedKey(null); }}
          detailTitle={selectedRow ? (selectedRow.title || selectedRow.piiType) : 'Consent'}
        />
      </>
    );
  }

  return (
    <ScreenLayout>
      {header}
      <PageBody>{body}</PageBody>

      <SearchResultsSheet
        matches={searchResults ? searchResults.found : null}
        query={searchResults ? searchResults.query : ''}
        onClose={() => setSearchResults(null)}
        onOpenPerson={openSearchMatch}
      />
      <PersonSheet
        person={person}
        purposes={vault.summary?.purposes || []}
        canRecord={canRecord}
        onClose={() => setPerson(null)}
        onRecorded={decisionRecorded}
      />
    </ScreenLayout>
  );
}

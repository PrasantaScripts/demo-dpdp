// The Consent record vault on the Monitor page.
//
// It draws what is actually in the vault: consents per purpose, per PII type,
// and the people behind either number. When the vault cannot be read it says
// so rather than showing a figure that is not true.
//
// The application comes from the shell's switcher; the card has no picker of
// its own, so the two can never disagree.
//
// Reads: GET /consent/summary, /consent/purposes/:key/principals,
// /consent/pii/:code/principals, /consent/principals/search,
// /consent/principals/:id/history. The summary is also what Monitor's
// "Active consents" and "Withdrawals" figures show (D-10), passed up through
// `onSummaryChange` so the page never asks for it twice.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Search } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils.js';
import * as consentApi from '@/api/consent.api.js';
import { MonitorPanel } from './MonitorPanel.jsx';
import { RecordsSheet, SearchResultsSheet } from './VaultSheets.jsx';

/** The card's element id: Monitor's vault figures move focus here. */
export const VAULT_ELEMENT_ID = 'consent-vault';

const ROW_FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

// A failed read is shown as "nothing" (the sheet closes, the list is empty),
// as before; the reason goes to the browser console so it is not lost.
function warnAndUse(fallback) {
  return (error) => {
    console.warn('[consent vault] read failed:', error?.message || error);
    return fallback;
  };
}

function PurposeRow({ purpose, mostHeld, onOpen }) {
  return (
    <li>
      <button type="button" className={cn('state-layer flex w-full flex-col gap-1.5 px-2 py-2 text-left', ROW_FOCUS)} onClick={() => onOpen(purpose.purpose_key)}>
        <span className="flex w-full items-baseline justify-between gap-3 text-sm">
          <span className="min-w-0 font-medium text-foreground">{purpose.title || purpose.purpose_key}</span>
          <span className="shrink-0 tabular-nums text-foreground">
            {formatNumber(purpose.count)}
            {purpose.withdrawn > 0 && <span className="text-muted-foreground"> · {formatNumber(purpose.withdrawn)} withdrawn</span>}
          </span>
        </span>
        <span aria-hidden="true" className="block h-1 w-full bg-muted">
          <span className="block h-full bg-chart-1" style={{ width: `${(purpose.count / mostHeld) * 100}%` }} />
        </span>
      </button>
    </li>
  );
}

function PiiChip({ pii, onOpen }) {
  const countText = pii.withdrawn > 0
    ? `${formatNumber(pii.count)} · ${formatNumber(pii.withdrawn)} withdrawn`
    : formatNumber(pii.count);
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(pii.pii_type)}
        className={cn('state-layer inline-flex h-7 items-center gap-1.5 border border-input px-2 text-xs', ROW_FOCUS)}
      >
        <span className="font-mono text-foreground">{pii.pii_type}</span>
        <span className="tabular-nums text-muted-foreground">{countText}</span>
      </button>
    </li>
  );
}

/**
 * @param {{ onSummaryChange?: Function, actions?: React.ReactNode }} props
 *   actions: the header's link to the full Consent vault page (passed by
 *   MonitorPage, so the card itself needs no router)
 */
export function ConsentVaultCard({ onSummaryChange, actions }) {
  // Whichever application the shell is showing.
  const currentAppId = useSelector((state) => state.session?.currentAppId);
  const appList = useSelector((state) => state.session?.appList) || [];
  const applicationName = appList.find((app) => String(app.id) === String(currentAppId))?.name || null;

  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState(null);
  const [drill, setDrill] = useState(null);
  // The person whose history is open: { row, history } (history null while loading).
  const [person, setPerson] = useState(null);

  // Kept in a ref so a new callback from the page does not re-read the vault.
  const summaryListener = useRef(onSummaryChange);
  summaryListener.current = onSummaryChange;

  const scope = useCallback(
    () => (currentAppId ? { application_id: String(currentAppId) } : undefined),
    [currentAppId]
  );

  useEffect(() => {
    let cancelled = false;
    setError('');
    summaryListener.current?.({ status: 'loading', summary: null });
    consentApi.consentSummary(currentAppId ? { application_id: String(currentAppId) } : undefined)
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        summaryListener.current?.({ status: 'ready', summary: data });
      })
      .catch(() => {
        if (cancelled) return;
        setSummary(null);
        setError('The consent vault could not be read.');
        summaryListener.current?.({ status: 'error', summary: null });
      });
    return () => { cancelled = true; };
  }, [currentAppId]);

  async function openPurpose(purposeKey) {
    setDrill({ kind: 'purpose', loading: true });
    const data = await consentApi.purposePrincipals(purposeKey, scope()).catch(warnAndUse(null));
    setDrill(data ? { kind: 'purpose', ...data } : null);
  }

  async function openPii(code) {
    setDrill({ kind: 'pii', loading: true });
    const data = await consentApi.piiPrincipals(code, scope()).catch(warnAndUse(null));
    setDrill(data ? { kind: 'pii', ...data } : null);
  }

  async function openPerson(row) {
    setPerson({ row, history: null });
    const history = await consentApi.principalHistory(row.principal_id).catch(warnAndUse([]));
    setPerson({ row, history });
  }

  function closeDrill() {
    setDrill(null);
    setPerson(null);
  }

  // Under two characters there is nothing worth asking for: the results open empty.
  async function search(event) {
    event?.preventDefault();
    if (query.trim().length < 2) { setMatches([]); return; }
    const found = await consentApi.principalSearch(query.trim()).catch(warnAndUse([]));
    setMatches(found);
  }

  const purposes = summary?.purposes || [];
  const piiCloud = summary?.pii_cloud || [];
  let mostHeld = 1;
  for (const purpose of purposes) mostHeld = Math.max(mostHeld, purpose.count);

  return (
    <MonitorPanel
      id={VAULT_ELEMENT_ID}
      tabIndex={-1}
      title="Consent record vault"
      hint="Immutable ledger · application → purpose · select a row for its principals"
      actions={actions}
      className="outline-none"
    >
      <form role="search" aria-label="Search the vault" className="flex items-center gap-2" onSubmit={search}>
        <div className="relative min-w-0 flex-1">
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

      {error && <p role="alert" className="mt-3 text-sm text-critical">{error}</p>}

      {!error && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-foreground">{applicationName || 'All applications'}</span>
            <span className="tabular-nums text-muted-foreground">{formatNumber(summary?.total_consents ?? 0)} consents</span>
          </div>

          {purposes.length === 0 && <p className="text-sm text-muted-foreground">Nobody has answered a screen yet.</p>}
          {purposes.length > 0 && (
            <ul className="-mx-2 flex flex-col">
              {purposes.map((purpose) => (
                <PurposeRow key={purpose.purpose_key} purpose={purpose} mostHeld={mostHeld} onOpen={openPurpose} />
              ))}
            </ul>
          )}

          {piiCloud.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <h3 className="text-sm font-medium text-muted-foreground">By PII type</h3>
              <ul className="flex flex-wrap gap-1.5">
                {piiCloud.map((pii) => <PiiChip key={pii.pii_type} pii={pii} onOpen={openPii} />)}
              </ul>
            </div>
          )}
        </div>
      )}

      <SearchResultsSheet matches={matches} query={query} onClose={() => setMatches(null)} />
      <RecordsSheet
        drill={drill}
        person={person}
        applicationName={applicationName}
        onOpenPerson={openPerson}
        onBack={() => setPerson(null)}
        onClose={closeDrill}
      />
    </MonitorPanel>
  );
}

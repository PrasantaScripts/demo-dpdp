// The side sheets the Consent record vault opens: search results, and the
// people behind one number (a purpose or a PII type) with each person's
// history. History opens inside the same sheet with a Back button, so two
// modal layers never stack (docs/DESIGN.md §7); Escape steps back first.
import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/primitives/sheet.jsx';
import { LoadingBlock } from '@/components/display/EmptyState.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { formatNumber } from '@/lib/formatNumber.js';
import { scriptLang } from './displayText.js';
import { HistoryTable, RecordsTable, personLabel } from './VaultTables.jsx';

/** A match's name and ids. With `onOpen` the name is a button that opens the person. */
function MatchName({ match, onOpen }) {
  const name = <span className="text-sm font-medium text-foreground" lang={scriptLang(match.name)}>{personLabel(match)}</span>;
  if (!onOpen) return name;
  return (
    <button
      type="button"
      onClick={() => onOpen(match)}
      className="state-layer -mx-1 self-start px-1 text-left underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {name}
    </button>
  );
}

/**
 * Whoever the vault search found. Results show the current state per purpose.
 * `onOpenPerson` (Consent vault page) makes each name open that person's history.
 */
export function SearchResultsSheet({ matches, query, onClose, onOpenPerson }) {
  return (
    <Sheet open={matches !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>{`Principals matching "${query}"`}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          {matches?.length === 0 && <p className="text-sm text-muted-foreground">Nobody in the vault matches that.</p>}
          <ul>
            {(matches || []).map((match) => (
              <li key={match.id} className="flex flex-col gap-1 border-b border-border py-3 first:pt-0">
                <MatchName match={match} onOpen={onOpenPerson} />
                <span className="font-mono text-xs text-muted-foreground">{match.masked_email || '—'} · {match.external_user_id}</span>
                <span className="flex flex-wrap gap-1">
                  {(match.purposes || []).map((purpose) => (
                    <ToneBadge
                      key={purpose.purpose_key}
                      tone={purpose.current === 'accepted' ? 'success' : 'critical'}
                      label={`${purpose.purpose_key}: ${purpose.current}`}
                    />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

/** The line under a drill-down's title: how many hold it, how many withdrew. */
function drillSubLine(drill, applicationName) {
  if (drill.kind === 'pii') {
    const parts = [`${formatNumber(drill.consents)} consents across ${drill.purposes} purposes cover this PII type`];
    if (drill.withdrawn > 0) parts.push(`${formatNumber(drill.withdrawn)} withdrawn`);
    return parts.join(' · ');
  }
  const parts = [
    applicationName,
    `${formatNumber(drill.active)} accepted`,
    `${formatNumber(drill.withdrawn)} withdrawn`,
    `retention: ${drill.retention_text || '—'}`
  ];
  return parts.filter(Boolean).join(' · ');
}

function drillTitle(drill) {
  if (drill.kind === 'pii') return drill.pii_type;
  return drill.title || 'Consents';
}

function DrillView({ drill, applicationName, onOpenPerson }) {
  const rows = drill.principals || [];
  const purposesInDrill = [...new Set(rows.map((record) => record.purpose_key))];
  // Which purpose these records belong to: the purpose itself, or the one
  // purpose a PII type is held under, or the PII type when there are several.
  let subject = drill.pii_type;
  if (drill.kind === 'purpose') subject = drill.title || drill.purpose_key;
  else if (purposesInDrill.length === 1) subject = purposesInDrill[0];

  return (
    <>
      <p className="mb-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{applicationName || 'All applications'}</span>
        {' · '}
        <span>{subject} — who holds it now</span>
      </p>
      <RecordsTable rows={rows} showPurpose={drill.kind === 'pii' && purposesInDrill.length > 1} onOpen={onOpenPerson} />
    </>
  );
}

/**
 * The drill-down sheet. `drill` is null (closed), `{ kind, loading: true }`
 * while the read runs, or the response. `person` is null, or the row whose
 * history is shown with `history` (null while loading).
 */
export function RecordsSheet({ drill, person, applicationName, onOpenPerson, onBack, onClose }) {
  const ready = drill && !drill.loading;
  const showingPerson = Boolean(person);

  let title = drill ? drillTitle(drill) : '';
  let subLine = ready ? drillSubLine(drill, applicationName) : null;
  if (showingPerson) {
    title = personLabel(person.row) || 'History';
    subLine = `${person.row.masked_email || '—'} · ${person.row.external_user_id}`;
  }

  return (
    <Sheet open={Boolean(drill)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent
        // Without a sub line there is nothing to describe the sheet.
        {...(subLine ? {} : { 'aria-describedby': undefined })}
        className="sm:max-w-[640px]"
        onEscapeKeyDown={(event) => {
          if (!showingPerson) return;
          event.preventDefault();
          onBack();
        }}
      >
        <SheetHeader>
          {showingPerson && (
            <Button variant="ghost" size="sm" className="-ml-2.5 self-start text-muted-foreground" onClick={onBack}>
              <ArrowLeft aria-hidden="true" />
              Back to {drillTitle(drill)}
            </Button>
          )}
          <SheetTitle lang={showingPerson ? scriptLang(person.row.name) : undefined}>{title}</SheetTitle>
          {subLine && <SheetDescription>{subLine}</SheetDescription>}
        </SheetHeader>
        <SheetBody>
          {!ready && <LoadingBlock lines={4} />}
          {ready && !showingPerson && (
            <DrillView drill={drill} applicationName={applicationName} onOpenPerson={onOpenPerson} />
          )}
          {ready && showingPerson && person.history === null && <p className="text-sm text-muted-foreground">Loading…</p>}
          {ready && showingPerson && person.history && <HistoryTable events={person.history} />}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

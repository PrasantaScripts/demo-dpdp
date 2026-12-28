// The two record tables of the Consent record vault: who holds a purpose or
// PII type now, and one person's history. Dates stay plain (YYYY-MM-DD) so
// they read and sort the same everywhere.
import React from 'react';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { cn } from '@/lib/utils.js';
import { scriptLang } from './displayText.js';

const HEAD_CLASS = 'h-8 px-3 text-left text-xs font-medium text-muted-foreground first:pl-0';
const CELL_CLASS = 'px-3 py-2 align-middle first:pl-0';
const ROW_FOCUS = 'outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

export const day = (value) => (value ? String(value).slice(0, 10) : '—');

/** The name a person goes by here: their name, else the id the customer's system gave them. */
export function personLabel(person) {
  return person?.name || person?.external_user_id || '';
}

/**
 * Accepted or withdrawn, in the words the record uses. Withdrawn is shown in
 * the critical tone on purpose: it is consent taken back (T-VAULT-83).
 */
export function ConsentStateBadge({ decision, label }) {
  const accepted = decision === 'accepted';
  const text = label ?? (accepted ? 'Accepted' : 'Withdrawn');
  return <ToneBadge tone={accepted ? 'success' : 'critical'} label={text} />;
}

/**
 * One row per person and purpose, as it stands now. `showPurpose` adds the
 * Purpose column when a PII drill-down spans more than one purpose. A row
 * opens that person's history (click or Enter). `ariaLabel` names the table
 * where nothing visible does (the Consent vault page's detail panel).
 */
export function RecordsTable({ rows, showPurpose, onOpen, ariaLabel }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Nobody yet.</p>;
  }

  return (
    <table className="w-full text-sm" aria-label={ariaLabel}>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className={HEAD_CLASS}>Principal</th>
          <th scope="col" className={HEAD_CLASS}>Contact</th>
          {/* The day of the action: an acceptance or a withdrawal. */}
          <th scope="col" className={HEAD_CLASS}>Date</th>
          {showPurpose && <th scope="col" className={HEAD_CLASS}>Purpose</th>}
          <th scope="col" className={HEAD_CLASS}>Channel</th>
          <th scope="col" className={HEAD_CLASS}>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((record, index) => (
          <tr
            key={`${record.principal_id}-${record.purpose_key}-${index}`}
            className={cn('state-layer cursor-pointer border-b border-border', ROW_FOCUS)}
            tabIndex={0}
            title="Open this person's history"
            onClick={() => onOpen(record)}
            onKeyDown={(event) => { if (event.key === 'Enter') onOpen(record); }}
          >
            <td className={cn(CELL_CLASS, 'font-medium text-foreground')} lang={scriptLang(record.name)}>{personLabel(record)}</td>
            <td className={cn(CELL_CLASS, 'font-mono text-xs text-muted-foreground')}>{record.masked_email || '—'}</td>
            <td className={cn(CELL_CLASS, 'whitespace-nowrap font-mono text-xs tabular-nums')}>{day(record.occurred_at)}</td>
            {showPurpose && <td className={cn(CELL_CLASS, 'font-mono text-xs')}>{record.purpose_key}</td>}
            <td className={CELL_CLASS}>{record.channel || '—'}</td>
            <td className={CELL_CLASS}>
              <ConsentStateBadge decision={record.state === 'active' ? 'accepted' : 'withdrawn'} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Every action one person took, newest first. */
export function HistoryTable({ events }) {
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">No actions recorded.</p>;
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className={HEAD_CLASS}>Date</th>
          <th scope="col" className={HEAD_CLASS}>Purpose</th>
          <th scope="col" className={HEAD_CLASS}>Channel</th>
          <th scope="col" className={HEAD_CLASS}>Screen</th>
          <th scope="col" className={HEAD_CLASS}>Status</th>
        </tr>
      </thead>
      <tbody>
        {events.map((event, index) => (
          <tr key={`${event.occurred_at}-${event.purpose_key}-${index}`} className="border-b border-border">
            <td className={cn(CELL_CLASS, 'whitespace-nowrap font-mono text-xs tabular-nums')}>{day(event.occurred_at)}</td>
            <td className={cn(CELL_CLASS, 'font-mono text-xs')}>{event.purpose_key}</td>
            <td className={CELL_CLASS}>{event.channel || '—'}</td>
            <td className={cn(CELL_CLASS, 'font-mono text-xs')}>
              {event.screen_id ? `${event.screen_id} v${event.screen_version}` : '—'}
            </td>
            <td className={CELL_CLASS}><ConsentStateBadge decision={event.decision} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

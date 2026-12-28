import React from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Button } from '../../../../components/primitives/button.jsx';
import { StatusBadge } from '../../../../components/display/StatusBadge.jsx';
import { decodeDisplayText } from '../../../../lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '../../../../lib/formatIdentifierLabel.js';
import { cn } from '@/lib/utils';
import { PiiPicker } from '../../PiiPicker.jsx';

// The purpose block's notice binding, as a badge.
export const NOTICE_BADGE = {
  'notice bound': { status: 'published', label: 'Notice published' },
  'notice not published': { status: 'pending_approval', label: 'Notice not published' },
  'no notice': { status: 'missing', label: 'No notice' }
};

function ItemChip({ item, onToggle }) {
  return (
    <button type="button" data-item-chip="" data-item-code={item.label} data-size="compact" aria-pressed={item.on}
      title={item.label} onClick={onToggle}
      className={cn('inline-flex h-6 items-center gap-1 border px-1.5 text-xs state-layer',
        item.on ? 'border-primary bg-primary/10 text-foreground' : 'border-input bg-card text-muted-foreground')}>
      {item.on ? <Check className="size-3" aria-hidden="true" /> : <Plus className="size-3" aria-hidden="true" />}
      {formatIdentifierLabel(item.label)}
    </button>
  );
}

/**
 * One purpose on the screen: its title (the key in mono below it), the
 * notice binding, what it is used for, and its data items. Items from the
 * purpose record come first; anything else fails check C11 and sits apart.
 *
 * The handlers take the purpose key first: onRemove(key),
 * onToggleItem(key, label), onAddItem(key, label). Memoised (2026-12-08):
 * with the same purpose and the same handlers there is nothing to redraw.
 */
export const PurposeCard = React.memo(function PurposeCard({ purpose, record, onRemove, onToggleItem, onAddItem }) {
  const recordItems = new Set(record?.pii_types || []);
  const fromRecord = purpose.items.filter((item) => recordItems.has(item.label));
  const others = purpose.items.filter((item) => !recordItems.has(item.label));
  let onCount = 0;
  for (const item of purpose.items) if (item.on) onCount += 1;
  const badge = NOTICE_BADGE[purpose.notice] || NOTICE_BADGE['no notice'];

  return (
    <article data-purpose={purpose.key} className="border border-border bg-card">
      <header className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-border px-4 py-3">
        <div className="min-w-[12rem] flex-1">
          <h5 className="text-base font-medium text-foreground">{decodeDisplayText(purpose.title)}</h5>
          <span className="font-mono text-xs text-muted-foreground">{purpose.key}</span>
        </div>
        <StatusBadge status={badge.status} label={badge.label} />
        <span className="shrink-0 pt-0.5 font-mono text-xs tabular-nums text-muted-foreground">{`${onCount}/${purpose.items.length} items`}</span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${purpose.key}`} className="-my-1 text-muted-foreground" onClick={() => onRemove(purpose.key)}>
          <X aria-hidden="true" />
        </Button>
      </header>
      <div className="flex flex-col gap-3 px-4 py-3">
        {purpose.desc
          ? <p className="text-sm text-muted-foreground">{decodeDisplayText(purpose.desc)}</p>
          : <p className="text-sm text-critical">No description in the purpose record (check C9).</p>}
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">
            From the purpose record
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {fromRecord.map((item) => <ItemChip key={item.label} item={item} onToggle={() => onToggleItem(purpose.key, item.label)} />)}
            {fromRecord.length === 0 && <span className="text-xs text-muted-foreground">None recorded.</span>}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Other data items (not in the purpose record)</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {others.map((item) => <ItemChip key={item.label} item={item} onToggle={() => onToggleItem(purpose.key, item.label)} />)}
            <PiiPicker taken={purpose.items.map((item) => item.label)} onPick={(label) => onAddItem(purpose.key, label)} />
          </div>
        </div>
      </div>
    </article>
  );
});

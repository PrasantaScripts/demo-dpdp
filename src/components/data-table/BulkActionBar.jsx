import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { DisabledReason } from '@/components/display/DisabledReason.jsx';

/** `disabled` / `disabledReason` may be fixed or worked out from the ticked rows. */
function resolve(value, records) {
  return typeof value === 'function' ? value(records) : value;
}

/**
 * Shown while rows are ticked: the count, the actions the screen passed in
 * (and nothing else), and Clear selection. An action is called with the
 * ticked records and `{ clearSelection }`, so it can untick them once it is
 * done (useBulkAction does).
 * @param {{
 *   selectedRecords: Object[],
 *   actions: {
 *     label: string, icon?: any, destructive?: boolean,
 *     onSelect: (records: Object[], helpers: { clearSelection: () => void }) => void,
 *     disabled?: boolean | ((records: Object[]) => boolean),
 *     disabledReason?: string | null | ((records: Object[]) => string | null)
 *   }[],
 *   onClear: () => void
 * }} props
 */
export function BulkActionBar({ selectedRecords, actions, onClear }) {
  if (selectedRecords.length === 0) return null;
  return (
    <div role="region" aria-label="Bulk actions" className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-t border-border bg-muted px-3 py-1.5" data-bulk-bar="">
      <span className="text-sm font-medium tabular-nums text-foreground" aria-live="polite">
        {selectedRecords.length.toLocaleString('en-IN')} selected
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {actions.map((action) => {
          const Icon = action.icon;
          const disabled = Boolean(resolve(action.disabled, selectedRecords));
          const reason = disabled ? resolve(action.disabledReason, selectedRecords) : null;
          return (
            <DisabledReason key={action.label} reason={reason}>
              <Button
                variant={action.destructive ? 'destructive' : 'outline'}
                size="sm"
                disabled={disabled}
                onClick={() => action.onSelect(selectedRecords, { clearSelection: onClear })}
              >
                {Icon && <Icon aria-hidden="true" />}
                {action.label}
              </Button>
            </DisabledReason>
          );
        })}
      </div>
      <Button variant="ghost" size="sm" className="ml-auto" onClick={onClear}>
        <X aria-hidden="true" />
        Clear selection
      </Button>
    </div>
  );
}

import React from 'react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/primitives/tooltip.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { cn } from '@/lib/utils';

const CHIP_CLASS = 'inline-flex h-6 max-w-full items-center border border-border px-1.5 text-xs text-foreground';

/** True for values worth showing: drops null, undefined and blank strings. */
function hasContent(item) {
  if (item === null || item === undefined) return false;
  return String(item).trim() !== '';
}

/**
 * Square chips for PII types, purposes and similar short lists
 * (docs/DESIGN.md §8). Empty and blank values are dropped. Past `max` items
 * the rest collapse into a "+N" chip whose tooltip lists them.
 * Each chip's `title` holds the raw identifier, so search terms stay findable.
 * Needs a TooltipProvider above it (AppShell provides one).
 *
 * @example <TagList items={['EmailAddress', 'PhoneNumber', 'PANNumber']} />
 *
 * @param {object} props
 * @param {Array<string|null|undefined>} props.items raw values
 * @param {number} [props.max=4] chips shown before "+N"
 * @param {(raw: string) => string} [props.format=formatIdentifierLabel] raw value → chip text
 * @param {boolean} [props.mono=false] show chips in mono (IDs, table names)
 * @param {string} [props.emptyLabel='None'] muted text when nothing is left to show
 * @param {string} [props.className]
 */
export function TagList({ items, max = 4, format = formatIdentifierLabel, mono = false, emptyLabel = 'None', className }) {
  const visibleItems = [];
  for (const item of items || []) {
    if (hasContent(item)) visibleItems.push(String(item).trim());
  }

  if (visibleItems.length === 0) {
    return <span className={cn('text-sm text-muted-foreground', className)}>{emptyLabel}</span>;
  }

  const shownItems = visibleItems.slice(0, max);
  const hiddenItems = visibleItems.slice(max);
  const hiddenLabels = hiddenItems.map((item) => format(item));
  const chipClass = cn(CHIP_CLASS, mono && 'font-mono');

  return (
    <ul className={cn('flex flex-wrap items-center gap-1', className)}>
      {shownItems.map((item, index) => (
        <li key={`${item}-${index}`} className={chipClass} title={item}>
          <span className="truncate">{format(item)}</span>
        </li>
      ))}
      {hiddenItems.length > 0 && (
        <li>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`${hiddenItems.length} more: ${hiddenLabels.join(', ')}`}
                className={cn(CHIP_CLASS, 'state-layer tabular-nums text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')}
              >
                +{hiddenItems.length}
              </button>
            </TooltipTrigger>
            <TooltipContent>{hiddenLabels.join(', ')}</TooltipContent>
          </Tooltip>
        </li>
      )}
    </ul>
  );
}

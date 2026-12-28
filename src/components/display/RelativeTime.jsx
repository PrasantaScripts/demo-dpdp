import React from 'react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/primitives/tooltip.jsx';
import { formatExact, formatRelative } from '@/lib/relativeTime.js';
import { cn } from '@/lib/utils';

/** Machine-readable value for <time dateTime>. Date-only strings stay date-only. */
function machineDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * A date shown relative ("3 days ago") with the exact date and time
 * ("24 Jul 2026, 14:05") in a tooltip (docs/DESIGN.md §4). Missing or invalid
 * dates show a muted "—". Needs a TooltipProvider above it (AppShell has one).
 *
 * @example <RelativeTime value={request.receivedAt} />
 *
 * @param {object} props
 * @param {string|number|Date|null|undefined} props.value ISO string, timestamp or Date
 * @param {string} [props.className]
 */
export function RelativeTime({ value, className }) {
  const relativeText = formatRelative(value);
  if (relativeText === '') {
    return <span className={cn('text-muted-foreground', className)}>—</span>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <time dateTime={machineDate(value)} className={cn('tabular-nums', className)}>
          {relativeText}
        </time>
      </TooltipTrigger>
      <TooltipContent>{formatExact(value)}</TooltipContent>
    </Tooltip>
  );
}

import React from 'react';
import { EMPTY_VALUE, formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils';

/**
 * A number with Indian digit grouping and tabular figures
 * (docs/DESIGN.md §4): 1234567 → "12,34,567". Missing values show a muted "—".
 * Named NumberText, not Number, so it never shadows the global Number().
 *
 * @example <NumberText value={recordCount} unit="records" />
 *
 * @param {object} props
 * @param {number|string|null|undefined} props.value
 * @param {string} [props.unit] shown after the number in muted text
 * @param {string} [props.className]
 */
export function NumberText({ value, unit, className }) {
  const formatted = formatNumber(value);
  if (formatted === EMPTY_VALUE) {
    return <span className={cn('text-muted-foreground', className)}>{EMPTY_VALUE}</span>;
  }

  return (
    <span className={cn('tabular-nums', className)}>
      {formatted}
      {unit && <span className="text-muted-foreground"> {unit}</span>}
    </span>
  );
}

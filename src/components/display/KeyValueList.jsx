import React from 'react';
import { cn } from '@/lib/utils';

/** null, undefined and '' count as "no value"; 0 and false are real values. */
function isEmptyValue(value) {
  return value === null || value === undefined || value === '';
}

/**
 * Label and value pairs for detail panels (docs/DESIGN.md §8): a 160px muted
 * 13px label column and 14px values. Rows without a value are hidden, unless
 * `showEmpty` is set, in which case they show a muted "—".
 *
 * @example
 * <KeyValueList items={[
 *   { label: 'Request ID', value: 'DSAR-2026-126', mono: true },
 *   { label: 'Owner', value: owner?.name, hint: 'Assigned automatically' },
 * ]} />
 *
 * @param {object} props
 * @param {Array<{ label: string, value: React.ReactNode, mono?: boolean, hint?: React.ReactNode }>} props.items
 * @param {1|2} [props.columns=1] two columns of rows from 768px up
 * @param {boolean} [props.showEmpty=false] keep rows without a value, shown as "—"
 * @param {string} [props.className]
 */
export function KeyValueList({ items, columns = 1, showEmpty = false, className }) {
  const rows = [];
  for (const item of items || []) {
    if (showEmpty || !isEmptyValue(item.value)) rows.push(item);
  }
  if (rows.length === 0) return null;

  return (
    <dl className={cn('grid gap-x-8 gap-y-3', columns === 2 && 'md:grid-cols-2', className)}>
      {rows.map((row, index) => {
        const empty = isEmptyValue(row.value);
        return (
          <div key={`${row.label}-${index}`} className="grid min-w-0 grid-cols-[160px_minmax(0,1fr)] gap-x-4">
            <dt className="text-sm text-muted-foreground">{row.label}</dt>
            <dd className="min-w-0">
              {empty ? (
                <span className="text-base text-muted-foreground">—</span>
              ) : (
                <span className={cn('break-words', 'text-foreground', row.mono ? 'font-mono text-xs' : 'text-base')}>
                  {row.value}
                </span>
              )}
              {row.hint && <span className="mt-0.5 block text-xs text-muted-foreground">{row.hint}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { IdentifierText } from '@/components/display/IdentifierText.jsx';
import { formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils.js';
import { clauseLink } from './monitorLinks.js';
import { NOT_MEASURED } from './metrics.js';

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

/**
 * One Monitor panel: a 16px title, an optional clause reference in mono
 * (links to Clause ↔ Control), one muted hint line and actions on the right.
 * 16px padding on every side (docs/DESIGN.md §5).
 */
export function MonitorPanel({ id, title, clause, hint, actions, children, className, bodyClassName, ...props }) {
  const titleId = useId();
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={cn('flex min-w-0 flex-col gap-3 border border-border bg-card p-4', className)}
      {...props}
    >
      <header className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1">
        {/* At least 12rem for the title: in a narrow column the actions move below it. */}
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 id={titleId} className="text-balance text-lg font-semibold text-foreground">{title}</h2>
            {clause && <IdentifierText value={clause} href={clauseLink(clause)} copyable={false} />}
          </div>
          {hint && <p className="text-pretty text-xs text-muted-foreground">{hint}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className={cn('min-w-0', bodyClassName)}>{children}</div>
    </section>
  );
}

/** A number, or the muted "Not measured yet" when there is no real source. */
function StatValue({ value, notMeasured }) {
  if (notMeasured) return <span className="text-sm text-muted-foreground">{NOT_MEASURED}</span>;
  const text = typeof value === 'number' ? formatNumber(value) : String(value ?? '—');
  return <span className="text-lg font-medium tabular-nums text-foreground">{text}</span>;
}

/**
 * A row of small figures separated by dividers. A stat with `href` is a link
 * to the screen that lists those records.
 *
 * @param {{ stats: Array<{ label: string, value?: number|string, href?: string, notMeasured?: boolean }> }} props
 */
export function StatGrid({ stats, className }) {
  return (
    <div
      className={cn('grid divide-x divide-border', className)}
      style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
    >
      {stats.map((stat) => {
        const body = (
          <>
            <StatValue value={stat.value} notMeasured={stat.notMeasured} />
            <span className="text-xs text-muted-foreground">{stat.label}</span>
          </>
        );
        const cellClass = 'flex min-w-0 flex-col gap-0.5 px-3 py-1 first:pl-0';
        if (stat.href) {
          return (
            <Link key={stat.label} to={stat.href} className={cn(cellClass, 'state-layer', FOCUS_RING)}>
              {body}
            </Link>
          );
        }
        return <div key={stat.label} className={cellClass}>{body}</div>;
      })}
    </div>
  );
}

/** A muted line under a panel's figures (the server's summary sentence). */
export function PanelNote({ children }) {
  if (!children) return null;
  return <p className="mt-3 text-pretty border-t border-border pt-3 text-sm text-muted-foreground">{children}</p>;
}

/** "Open vendor desk" style link button, with an optional count badge. */
export function DeskLink({ to, label, count, countLabel }) {
  return (
    <Link
      to={to}
      className={cn('state-layer inline-flex h-8 items-center gap-1.5 border border-input px-2.5 text-sm font-medium text-foreground', FOCUS_RING)}
    >
      {label}
      {count > 0 && (
        <span className="bg-muted px-1.5 text-xs tabular-nums text-muted-foreground" title={countLabel}>
          {formatNumber(count)}
        </span>
      )}
    </Link>
  );
}

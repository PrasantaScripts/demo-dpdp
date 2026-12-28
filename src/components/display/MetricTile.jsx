import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils';
import { Sparkline } from './Sparkline.jsx';

// `tone` colours only the value, for threshold states.
const VALUE_TONE_CLASS = {
  critical: 'text-critical',
  warning: 'text-warning'
};

const TILE_CLASS = 'flex min-w-0 flex-col gap-1 border border-border bg-card p-4 text-left';
const INTERACTIVE_CLASS = 'state-layer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** Numbers get Indian grouping; anything else (already formatted text, a node) is shown as is. */
function displayValue(value) {
  if (typeof value === 'number' || value === null || value === undefined) return formatNumber(value);
  return value;
}

/** Change against the previous run. Arrow + text, coloured by whether the change is good. */
function MetricDelta({ delta }) {
  const Arrow = delta.direction === 'down' ? ArrowDown : ArrowUp;
  const directionWord = delta.direction === 'down' ? 'Down' : 'Up';
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm tabular-nums', delta.good ? 'text-success' : 'text-critical')}>
      <Arrow className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="sr-only">{directionWord} </span>
      <span>{displayValue(delta.value)}</span>
      {delta.label && <span className="text-muted-foreground">{delta.label}</span>}
      <span className="sr-only"> compared with the previous run</span>
    </span>
  );
}

/**
 * One headline number (docs/DESIGN.md §8). No top stripe and no card inside
 * a card. The change and the sparkline appear only when real history is
 * passed in; never fake them. With `href` the whole tile is a router link to a
 * pre-filtered screen; with `onClick` it is a button. At most four in a row.
 *
 * @example
 * <MetricTile label="Open requests" value={42} href="/dsar?status=open"
 *   delta={{ value: 6, direction: 'up', good: false, label: 'since last run' }}
 *   sparkline={[30, 34, 36, 42]} />
 *
 * @param {object} props
 * @param {string} props.label 13px muted label
 * @param {number|string|null} props.value numbers are grouped en-IN; null shows "—"
 * @param {string} [props.unit] e.g. "%", "days"
 * @param {{ value: number|string, direction: 'up'|'down', good: boolean, label?: string }} [props.delta]
 * @param {number[]} [props.sparkline] real history, oldest first
 * @param {string} [props.href] internal route; makes the tile a link
 * @param {() => void} [props.onClick] makes the tile a button (ignored when href is set)
 * @param {React.ReactNode} [props.description] one muted line under the value
 * @param {'critical'|'warning'} [props.tone] colours the value for threshold states
 * @param {string} [props.className]
 */
export function MetricTile({ label, value, unit, delta, sparkline, href, onClick, description, tone, className }) {
  const hasValue = value !== null && value !== undefined && value !== '';
  // Joined by hand, not with cn(): tailwind-merge does not know the custom
  // "metric" font size, reads text-metric as a colour and would drop it.
  const valueClass = `text-metric font-medium tabular-nums ${VALUE_TONE_CLASS[tone] || 'text-foreground'}`;
  const body = (
    <>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className={valueClass}>
          {displayValue(value)}
        </span>
        {unit && hasValue && <span className="text-base text-muted-foreground">{unit}</span>}
      </span>
      {(delta || sparkline) && (
        <span className="flex items-center justify-between gap-3">
          {delta ? <MetricDelta delta={delta} /> : <span />}
          {sparkline && <Sparkline values={sparkline} />}
        </span>
      )}
      {description && <span className="text-sm text-muted-foreground">{description}</span>}
    </>
  );

  if (href) {
    return <Link to={href} className={cn(TILE_CLASS, INTERACTIVE_CLASS, className)}>{body}</Link>;
  }
  if (onClick) {
    return <button type="button" onClick={onClick} className={cn(TILE_CLASS, INTERACTIVE_CLASS, className)}>{body}</button>;
  }
  return <div className={cn(TILE_CLASS, className)}>{body}</div>;
}

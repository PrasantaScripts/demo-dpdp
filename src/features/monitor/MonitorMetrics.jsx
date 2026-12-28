import React from 'react';
import { Link } from 'react-router-dom';
import { MetricTile } from '@/components/display/MetricTile.jsx';
import { formatNumber } from '@/lib/formatNumber.js';
import { cn } from '@/lib/utils.js';
import { NOT_MEASURED } from './metrics.js';

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring';

// Sits in the tile's 28px value line, so "not measured" tiles keep the same height.
const notMeasuredValue = <span className="text-base font-normal text-muted-foreground">{NOT_MEASURED}</span>;

/** The four headline tiles. Each one links to the screen behind its number. */
export function PrimaryMetrics({ metrics }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map((metric) => (
        <div key={metric.key} data-metric={metric.key} className="flex min-w-0">
          <MetricTile
            className="flex-1"
            label={metric.label}
            value={metric.notMeasured ? notMeasuredValue : metric.value}
            unit={metric.notMeasured ? undefined : metric.unit}
            description={metric.description}
            tone={metric.tone}
            href={metric.href}
          />
        </div>
      ))}
    </div>
  );
}

function CompactValue({ metric }) {
  if (metric.notMeasured) return <span className="text-sm text-muted-foreground">{NOT_MEASURED}</span>;
  const text = typeof metric.value === 'number' ? formatNumber(metric.value) : (metric.value ?? '—');
  return (
    <span className="text-lg font-medium tabular-nums text-foreground">
      {text}
      {metric.unit && metric.value !== null && <span className="text-sm font-normal text-muted-foreground">{metric.unit}</span>}
    </span>
  );
}

/** One cell of the compact strip: a link, a button (vault figures) or plain text. */
function CompactMetric({ metric }) {
  const body = (
    <>
      <span className="text-xs text-muted-foreground">{metric.label}</span>
      <CompactValue metric={metric} />
      {metric.note && <span className="text-xs text-muted-foreground">{metric.note}</span>}
    </>
  );
  const cellClass = cn('flex min-w-0 flex-col gap-0.5 px-4 py-3 text-left', FOCUS_RING);

  if (metric.href) {
    return <Link to={metric.href} data-metric={metric.key} className={cn(cellClass, 'state-layer')}>{body}</Link>;
  }
  if (metric.onClick) {
    return (
      <button type="button" data-metric={metric.key} onClick={metric.onClick} className={cn(cellClass, 'state-layer')}>
        {body}
      </button>
    );
  }
  return <div data-metric={metric.key} className={cellClass}>{body}</div>;
}

/** The compact secondary strip: DPIA coverage, active consents, withdrawals, screen drop-off. */
export function SecondaryMetrics({ metrics }) {
  return (
    <div className="grid grid-cols-2 border border-border bg-card lg:grid-cols-4 lg:divide-x lg:divide-border">
      {metrics.map((metric) => <CompactMetric key={metric.key} metric={metric} />)}
    </div>
  );
}

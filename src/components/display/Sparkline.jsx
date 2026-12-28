import React from 'react';
import { formatNumber } from '@/lib/formatNumber.js';

const WIDTH = 80;
const HEIGHT = 24;
// Keeps the 1.5px stroke from being clipped at the top and bottom edges.
const PADDING = 1;

/** Only finite numbers can be plotted. */
function plottableValues(values) {
  const numbers = [];
  for (const value of values || []) {
    if (typeof value === 'number' && Number.isFinite(value)) numbers.push(value);
  }
  return numbers;
}

/**
 * Tiny trend line for MetricTile (docs/DESIGN.md §2.4): 1.5px stroke in
 * `--chart-1`, no axes, hidden from assistive technology, with a short
 * screen-reader summary instead. Renders nothing with fewer than two points.
 *
 * @param {object} props
 * @param {number[]} props.values oldest first
 */
export function Sparkline({ values }) {
  const numbers = plottableValues(values);
  if (numbers.length < 2) return null;

  const lowest = Math.min(...numbers);
  const highest = Math.max(...numbers);
  const range = highest - lowest;
  const stepX = WIDTH / (numbers.length - 1);

  const points = [];
  for (let index = 0; index < numbers.length; index += 1) {
    const x = index * stepX;
    // Higher values sit higher (SVG y grows downwards). A flat series has no
    // range to divide by, so it is drawn across the middle.
    const y = range === 0
      ? HEIGHT / 2
      : PADDING + (1 - (numbers[index] - lowest) / range) * (HEIGHT - PADDING * 2);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  const first = numbers[0];
  const last = numbers[numbers.length - 1];

  return (
    <span className="inline-flex" data-sparkline="">
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false" className="overflow-visible">
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="oklch(var(--chart-1))"
          strokeWidth="1.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="sr-only">
        {`Trend over the last ${numbers.length} values: from ${formatNumber(first)} to ${formatNumber(last)}.`}
      </span>
    </span>
  );
}

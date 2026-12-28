import React, { Suspense, lazy } from 'react';

import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/primitives/skeleton';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { buildLineageGraph, lineageCanvasSize } from './lineageModel.js';

// Read-only lineage graph for a trace (docs/ARCHITECTURE.md §12).
// React Flow is heavy, so the canvas sits in its own chunk and loads only
// when a screen actually shows a graph.
//
// The graph sizes itself to the chain: nodes keep their full size, the chain
// runs left to right when it fits and top to bottom in a narrow panel, and a
// tall chain scrolls inside `maxHeight`.
//
// Usage:
//   <LineageGraph trace={incident.trace} />
//   <LineageGraph trace={lineage.trace} direction="horizontal" sizeToContent maxWidth="90vw" maxHeight="70vh" />

const LineageGraphCanvas = lazy(() => import('./LineageGraphCanvas.jsx'));

export function LineageGraph({
  trace, direction = 'auto', sizeToContent = false, maxWidth = '100%', maxHeight = 560, className
}) {
  const hasSteps = Array.isArray(trace) && trace.length > 0;

  if (!hasSteps) {
    // Not a dead end (review R-25): says where lineage comes from and how to get there.
    return (
      <EmptyState
        className={cn('p-0', className)}
        title="No lineage recorded for this item."
        description="Lineage comes from analysis runs: a run that scans the systems holding this data adds it."
        action={{ label: 'Open analysis runs', href: '/settings/analysis-runs' }}
        actionVariant="outline"
      />
    );
  }

  // The skeleton takes the left-to-right height, the most common shape.
  const placeholderHeight = lineageCanvasSize(buildLineageGraph(trace)).height;

  return (
    <Suspense
      fallback={(
        <Skeleton
          className={cn('w-full', className)}
          style={{ height: placeholderHeight }}
          role="status"
          aria-label="Loading lineage graph"
        />
      )}
    >
      <LineageGraphCanvas
        trace={trace}
        direction={direction}
        sizeToContent={sizeToContent}
        maxWidth={maxWidth}
        maxHeight={maxHeight}
        className={className}
      />
    </Suspense>
  );
}

export default LineageGraph;

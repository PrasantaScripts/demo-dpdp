import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow, Controls, Handle, Position, BaseEdge, EdgeLabelRenderer, MarkerType, getStraightPath,
  useReactFlow, useStore
} from '@xyflow/react';
// Imported here only, so the React Flow styles ship in the lazy chunk.
import '@xyflow/react/dist/style.css';

import { cn } from '@/lib/utils';
import {
  buildLineageGraph,
  chooseLineageDirection,
  describeLineageSteps,
  horizontalContentWidth,
  fitLineageViewport,
  lineageCanvasSize,
  LINEAGE_MIN_ZOOM,
  CANVAS_PADDING,
  NODE_BOX_HEIGHT
} from './lineageModel.js';

// The React Flow half of the lineage graph (docs/ARCHITECTURE.md §12).
// Loaded through React.lazy by LineageGraph.jsx; do not import it directly.

// One token colour per node type, shown as the 8px square in the kind tag.
const TYPE_MARKER_CLASS = {
  ui: 'bg-chart-1',
  api: 'bg-chart-2',
  code: 'bg-chart-3',
  datastore: 'bg-chart-4',
  processor: 'bg-chart-5',
  edge: 'bg-muted-foreground'
};

// React Flow's own stylesheet is round, shadowed and light-only. These rules
// put it on our tokens so it follows the light and dark themes and stays
// square (DESIGN.md §3). Scoped to .lineage-graph so nothing else changes.
const FLOW_THEME_CSS = `
.lineage-graph .react-flow {
  --xy-background-color: transparent;
  --xy-node-border-radius: 0;
  --xy-node-boxshadow-hover: none;
  --xy-node-boxshadow-selected: none;
  --xy-edge-stroke: oklch(var(--muted-foreground));
  --xy-edge-stroke-width: 1.5;
  --xy-handle-background-color: transparent;
  --xy-handle-border-color: transparent;
  --xy-controls-box-shadow: none;
  --xy-controls-button-background-color: oklch(var(--card));
  --xy-controls-button-background-color-hover: oklch(var(--muted));
  --xy-controls-button-color: oklch(var(--foreground));
  --xy-controls-button-color-hover: oklch(var(--foreground));
  --xy-controls-button-border-color: oklch(var(--border) / var(--border-alpha));
  background: transparent;
}
.lineage-graph .react-flow__node { border-radius: 0; box-shadow: none; }
.lineage-graph .react-flow__node:focus-visible { outline: 2px solid oklch(var(--ring)); outline-offset: 2px; }
.lineage-graph .react-flow__handle { width: 1px; height: 1px; min-width: 0; min-height: 0; border: 0; border-radius: 0; opacity: 0; }
.lineage-graph .react-flow__edge-path { stroke: oklch(var(--muted-foreground)); stroke-width: 1.5; }
.lineage-graph .react-flow__edge.is-broken .react-flow__edge-path { stroke: oklch(var(--critical)); stroke-dasharray: 5 4; }
.lineage-graph .react-flow__controls {
  border: 1px solid oklch(var(--border) / var(--border-alpha));
  border-radius: 0;
  box-shadow: none;
}
.lineage-graph .react-flow__controls-button { border-radius: 0; }
.lineage-graph .react-flow__controls-button svg { fill: currentColor; }
`;

// Characters after which a long name may wrap: path, route and Schema.table
// separators, so "ShoppingCart.tblCartPatient" breaks at the dot, not mid-word.
const NAME_BREAK_AFTER = new Set(['/', '\\', '.', '_', ':', '-']);

/** The name with <wbr> break points after separators (adds no text). */
function BreakableName({ text }) {
  const parts = [];
  let segment = '';
  for (const character of text) {
    segment += character;
    if (NAME_BREAK_AFTER.has(character)) {
      parts.push(segment);
      segment = '';
    }
  }
  if (segment) parts.push(segment);

  const children = [];
  for (let index = 0; index < parts.length; index += 1) {
    children.push(parts[index]);
    if (index < parts.length - 1) children.push(<wbr key={index} />);
  }
  return <>{children}</>;
}

/**
 * One square node sized to its label: the kind as a small coloured tag, the
 * name in mono (two lines at most, full text in the title), and the break note
 * once, as a callout under the broken node.
 */
function LineageNode({ type, data }) {
  const vertical = data.direction === 'vertical';
  let borderClass = 'border border-border';
  if (data.broken) borderClass = 'border-2 border-critical';
  else if (data.hit) borderClass = 'border border-primary';

  return (
    <div className="relative" style={{ width: data.width }}>
      {vertical ? <Handle type="target" position={Position.Top} isConnectable={false} /> : null}
      <div
        className={cn('relative flex flex-col justify-center bg-card px-3 py-2', borderClass)}
        style={{ height: NODE_BOX_HEIGHT }}
        data-broken={data.broken ? 'true' : undefined}
        title={data.name}
      >
        {vertical ? null : <Handle type="target" position={Position.Left} isConnectable={false} />}
        <span className="inline-flex h-[18px] items-center gap-1.5 self-start bg-muted px-1.5 text-[11px] font-medium leading-none text-muted-foreground">
          <span aria-hidden className={cn('inline-block size-2 shrink-0', TYPE_MARKER_CLASS[type] || TYPE_MARKER_CLASS.code)} />
          {data.kindLabel}
        </span>
        <div className="mt-1.5 line-clamp-2 font-mono text-xs leading-4 text-card-foreground [overflow-wrap:anywhere]">
          <BreakableName text={data.displayName} />
        </div>
        {vertical ? null : <Handle type="source" position={Position.Right} isConnectable={false} />}
      </div>
      {data.note ? (
        <p className="mt-1.5 border-l-2 border-critical bg-critical-soft px-2 py-1 text-xs leading-4 text-critical">
          {data.note}
        </p>
      ) : null}
      {vertical ? <Handle type="source" position={Position.Bottom} isConnectable={false} /> : null}
    </div>
  );
}

// Defined once, outside render, so React Flow does not rebuild its node map.
const NODE_TYPES = {
  ui: LineageNode,
  api: LineageNode,
  code: LineageNode,
  datastore: LineageNode,
  edge: LineageNode,
  processor: LineageNode
};

/**
 * A straight edge. The edge into a broken step carries a small "Break" tag
 * centred in the gap between the two nodes, on its own background, so it never
 * sits on a node; the note itself is under the node.
 */
function LineageEdge({ id, sourceX, sourceY, targetX, targetY, markerEnd, data }) {
  const [path, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} />
      {data?.marker ? (
        <EdgeLabelRenderer>
          <span
            className="pointer-events-none absolute border border-critical bg-critical-soft px-1.5 text-[11px] font-medium leading-4 text-critical"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
            data-edge-marker="break"
          >
            {data.marker}
          </span>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}

const EDGE_TYPES = { lineage: LineageEdge };

const ARROW_PLAIN = { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'oklch(var(--muted-foreground))' };
const ARROW_BROKEN = { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'oklch(var(--critical))' };

// Model edges → React Flow edges with the broken styling and an arrow.
// Exported for tests: jsdom cannot measure nodes, so React Flow never draws edges there.
export function decorateEdges(modelEdges) {
  const decorated = [];
  for (const edge of modelEdges) {
    const flowEdge = { ...edge, focusable: false, selectable: false };
    flowEdge.markerEnd = edge.broken ? ARROW_BROKEN : ARROW_PLAIN;
    if (edge.broken) flowEdge.className = 'is-broken';
    decorated.push(flowEdge);
  }
  return decorated;
}

const PRO_OPTIONS = { hideAttribution: true };
const FIT_VIEW_OPTIONS = {
  padding: {
    top: `${CANVAS_PADDING.top}px`,
    right: `${CANVAS_PADDING.right}px`,
    bottom: `${CANVAS_PADDING.bottom}px`,
    left: `${CANVAS_PADDING.left}px`
  },
  // Small chains stay at full size instead of blowing up.
  maxZoom: 1
};

/**
 * Fits the chain to view from the layout's own size (fitLineageViewport), now
 * and whenever the canvas resizes. It does not wait for React Flow to measure
 * the nodes, so a panel or dialog that animates open cannot leave the view
 * fitted to a passing size.
 */
function FitChainToView({ graphSize }) {
  const { setViewport } = useReactFlow();
  const flowElement = useStore((state) => state.domNode);
  useLayoutEffect(() => {
    if (!flowElement) return undefined;
    const fit = () => {
      if (flowElement.clientWidth <= 0 || flowElement.clientHeight <= 0) return;
      setViewport(fitLineageViewport(graphSize, flowElement.clientWidth, flowElement.clientHeight));
    };
    fit();
    if (typeof window.ResizeObserver !== 'function') return undefined;
    const observer = new window.ResizeObserver(fit);
    observer.observe(flowElement);
    return () => observer.disconnect();
  }, [flowElement, graphSize, setViewport]);
  return null;
}

/** Layout width of `element` (ignores transforms), kept up to date; 0 until measured. */
function useElementWidth(elementRef) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;
    const measure = () => setWidth(element.clientWidth);
    measure();
    if (typeof window.ResizeObserver !== 'function') return undefined;
    const observer = new window.ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementRef]);
  return width;
}

/**
 * @param {object} props
 * @param {Array<object>} props.trace
 * @param {'auto'|'horizontal'|'vertical'} [props.direction] 'auto' runs left to
 *   right when the chain fits at full size, else top to bottom.
 * @param {boolean} [props.sizeToContent] the frame takes the chain's width (a dialog).
 * @param {string} [props.maxWidth] with sizeToContent: the widest the frame may get.
 * @param {number|string} [props.maxHeight] taller chains scroll inside the frame.
 */
export default function LineageGraphCanvas({
  trace, direction = 'auto', sizeToContent = false, maxWidth = '100%', maxHeight = 560, className
}) {
  const frameRef = useRef(null);
  const containerWidth = useElementWidth(frameRef);

  let resolvedDirection = direction;
  if (direction === 'auto') {
    resolvedDirection = chooseLineageDirection(containerWidth, horizontalContentWidth(trace));
  }

  const { nodes, edges, canvas, graphSize } = useMemo(() => {
    const graph = buildLineageGraph(trace, { direction: resolvedDirection });
    return {
      nodes: graph.nodes,
      edges: decorateEdges(graph.edges),
      canvas: lineageCanvasSize(graph),
      graphSize: { width: graph.width, height: graph.height }
    };
  }, [trace, resolvedDirection]);
  const stepLines = useMemo(() => describeLineageSteps(trace), [trace]);

  // A chain wider than the frame is shown zoomed out, so it needs less height.
  let canvasHeight = canvas.height;
  if (containerWidth > 0 && containerWidth < canvas.width) {
    const zoom = fitLineageViewport(graphSize, containerWidth, canvas.height).zoom;
    canvasHeight = lineageCanvasSize({ width: graphSize.width, height: Math.ceil(graphSize.height * zoom) }).height;
  }

  // The frame shows up to maxHeight; a taller (vertical) chain scrolls inside
  // it at full size rather than shrinking.
  const frameStyle = {
    height: typeof maxHeight === 'number' ? Math.min(canvasHeight, maxHeight) : `min(${canvasHeight}px, ${maxHeight})`
  };
  if (sizeToContent) {
    // Capped by `maxWidth` (a length, not a percentage: in a dialog a
    // percentage resolves against the grid track, which grows with this
    // width). A chain wider than that zooms out to fit.
    frameStyle.width = canvas.width;
    frameStyle.maxWidth = maxWidth;
  }

  return (
    <div
      ref={frameRef}
      className={cn('lineage-graph relative overflow-y-auto overscroll-contain border border-border bg-background', className)}
      style={frameStyle}
      data-direction={resolvedDirection}
    >
      <style>{FLOW_THEME_CSS}</style>
      <div style={{ height: canvasHeight }}>
        {/* Keyed by direction, so a switch lays out and fits the view again. */}
        <ReactFlow
          key={resolvedDirection}
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          minZoom={LINEAGE_MIN_ZOOM}
          maxZoom={1.5}
          // The wheel scrolls the page (or this frame); zoom is on the controls and pinch.
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={PRO_OPTIONS}
          aria-label="Lineage graph"
        >
          <Controls showInteractive={false} position="bottom-right" orientation="horizontal" fitViewOptions={FIT_VIEW_OPTIONS} />
          <FitChainToView graphSize={graphSize} />
        </ReactFlow>
      </div>
      <ol className="sr-only list-none" aria-label="Lineage steps">
        {stepLines.map((line, index) => (
          <li key={`${index}-${line}`}>{`${index + 1}. ${line}`}</li>
        ))}
      </ol>
    </div>
  );
}

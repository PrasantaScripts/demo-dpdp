// Pure model for the lineage graph (docs/ARCHITECTURE.md §12).
//
// A trace from /ui/rca or /ui/monitor is a linear chain of steps:
//   [{ name, kind: 'ui'|'api'|'code'|'datastore'|'edge'|'processor', hit?, broken?, caption? }]
// This file turns it into React Flow nodes and edges with fixed positions, so
// no layout library is needed. Each node is sized from its label (estimated
// from the monospace font, so the layout does not wait for a measurement), and
// the chain runs left to right when it fits, or top to bottom in a narrow
// container. No React here: the canvas renders what this returns, and the
// unit tests cover it directly.

export const LINEAGE_NODE_TYPES = ['ui', 'api', 'code', 'datastore', 'edge', 'processor'];

// ── Sizes (px). The node component draws to exactly these numbers. ──────────

export const NODE_MIN_WIDTH = 180;
export const NODE_MAX_WIDTH = 280;
// Every node box has the same height (kind tag + up to two lines of name), so
// a left-to-right chain lines up on one straight centre line.
export const NODE_BOX_HEIGHT = 80;
// Space between nodes: wide enough for the "Break" tag on an edge, which
// must never touch a node.
export const NODE_GAP_X = 72;
export const NODE_GAP_Y = 56;

// IBM Plex Mono at 12px advances 0.6em per character.
const NAME_CHAR_WIDTH = 7.2;
// px-3 on both sides plus a 2px border on both sides (the broken border).
const NODE_CHROME_WIDTH = 28;
// Longest name that still fits in two lines at the maximum width, with some
// slack because lines break at "/" and "." rather than mid-word.
const NAME_MAX_CHARS = 64;

// The break callout under the broken node: 12px sans text, 16px lines.
const CALLOUT_CHAR_WIDTH = 6.6;
const CALLOUT_CHROME_WIDTH = 22; // px-2 plus the 2px left rule plus rounding slack
const CALLOUT_LINE_HEIGHT = 16;
const CALLOUT_CHROME_HEIGHT = 18; // py-1.5 plus the 6px gap above it

// Padding fitView keeps around the chain; the bottom leaves room for the zoom controls.
export const CANVAS_PADDING = { top: 24, right: 32, bottom: 56, left: 32 };
export const MIN_CANVAS_HEIGHT = 200;
export const LINEAGE_MIN_ZOOM = 0.4;

const KIND_LABELS = {
  ui: 'UI',
  api: 'API',
  code: 'Code',
  datastore: 'Data store',
  edge: 'Edge',
  processor: 'Processor'
};

// Spellings older agent runs still emit for a known type (DESIGN.md §8 calls
// the data store "db").
const KIND_ALIASES = {
  db: 'datastore'
};

// Kinds drawn like a known type but keeping their own word as the tag:
// a vendor is a processor of the data, so it takes the processor colour.
const TYPE_ONLY_ALIASES = {
  vendor: 'processor'
};

function normaliseKind(kind) {
  if (typeof kind !== 'string') return '';
  return kind.trim().toLowerCase();
}

/**
 * React Flow node type for a trace step's `kind`. Unknown kinds draw as code.
 * @param {string|undefined} kind
 * @returns {'ui'|'api'|'code'|'datastore'|'edge'|'processor'}
 */
export function nodeTypeFor(kind) {
  const normalised = normaliseKind(kind);
  const resolved = KIND_ALIASES[normalised] || TYPE_ONLY_ALIASES[normalised] || normalised;
  if (LINEAGE_NODE_TYPES.includes(resolved)) return resolved;
  return 'code';
}

/**
 * The small type tag on a node. Known types get their display label; an
 * unknown kind keeps its own word ("file", "vendor") so nothing is lost.
 */
export function kindLabelFor(kind) {
  const normalised = normaliseKind(kind);
  const resolved = KIND_ALIASES[normalised] || normalised;
  if (KIND_LABELS[resolved]) return KIND_LABELS[resolved];
  if (normalised === '') return KIND_LABELS.code;
  return normalised.charAt(0).toUpperCase() + normalised.slice(1);
}

function nodeIdFor(index) {
  return `step-${index}`;
}

function isUsableStep(step) {
  return step !== null && typeof step === 'object';
}

function looksLikePath(name) {
  return /[/\\.]/.test(name);
}

/**
 * The name as drawn on the node. A path, route or `Schema.table` too long for
 * two lines keeps its start and its end (the file or table, which matter most)
 * around a "…". Other long names are left whole and clamped by CSS. The full
 * name is always in the node's title and aria-label.
 */
export function displayNameFor(name) {
  if (name.length <= NAME_MAX_CHARS || !looksLikePath(name)) return name;
  const keepEnd = Math.ceil((NAME_MAX_CHARS - 1) * 0.6);
  const keepStart = NAME_MAX_CHARS - 1 - keepEnd;
  return `${name.slice(0, keepStart)}…${name.slice(name.length - keepEnd)}`;
}

/** Node width for a name: one line when it fits, else the maximum width and two lines. */
export function nodeWidthFor(name) {
  const oneLineWidth = Math.ceil(name.length * NAME_CHAR_WIDTH + NODE_CHROME_WIDTH);
  if (oneLineWidth <= NODE_MIN_WIDTH) return NODE_MIN_WIDTH;
  if (oneLineWidth <= NODE_MAX_WIDTH) return oneLineWidth;
  return NODE_MAX_WIDTH;
}

/** Height of the break callout under a node of `width`, or 0 without a note. */
export function calloutHeightFor(note, width) {
  if (!note) return 0;
  const charsPerLine = Math.max(1, Math.floor((width - CALLOUT_CHROME_WIDTH) / CALLOUT_CHAR_WIDTH));
  const lineCount = Math.ceil(note.length / charsPerLine);
  return lineCount * CALLOUT_LINE_HEIGHT + CALLOUT_CHROME_HEIGHT;
}

/** The steps as plain node records, before any positions. */
function describeNodes(steps) {
  const records = [];
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    const name = step.name ? String(step.name) : 'Unnamed step';
    const type = nodeTypeFor(step.kind);
    const kindLabel = kindLabelFor(step.kind);
    const broken = step.broken === true;
    const hit = step.hit === true;
    const caption = step.caption ? String(step.caption) : '';
    // The break note shows once, as a callout under the broken node.
    const note = broken ? (caption || 'Broken here') : '';
    const displayName = displayNameFor(name);
    const width = nodeWidthFor(displayName);
    const calloutHeight = calloutHeightFor(note, width);

    let ariaLabel = `Step ${index + 1}: ${name}, ${kindLabel}`;
    if (broken) ariaLabel += caption ? `, broken: ${caption}` : ', broken';
    else if (hit) ariaLabel += ', on the affected path';

    records.push({ index, name, displayName, type, kindLabel, broken, hit, caption, note, width, calloutHeight, ariaLabel });
  }
  return records;
}

/** Total size of the chain laid out left to right. */
function horizontalSize(records) {
  let width = 0;
  let calloutHeight = 0;
  for (let index = 0; index < records.length; index += 1) {
    width += records[index].width;
    if (index > 0) width += NODE_GAP_X;
    calloutHeight = Math.max(calloutHeight, records[index].calloutHeight);
  }
  return { width, height: records.length > 0 ? NODE_BOX_HEIGHT + calloutHeight : 0 };
}

/** Total size of the chain laid out top to bottom. */
function verticalSize(records) {
  let width = 0;
  let height = 0;
  for (let index = 0; index < records.length; index += 1) {
    width = Math.max(width, records[index].width);
    height += NODE_BOX_HEIGHT + records[index].calloutHeight;
    if (index > 0) height += NODE_GAP_Y;
  }
  return { width, height };
}

/**
 * Width the chain needs left to right at full size, padding included.
 * The canvas compares it with its own width to pick a direction.
 */
export function horizontalContentWidth(trace) {
  const steps = Array.isArray(trace) ? trace.filter(isUsableStep) : [];
  return horizontalSize(describeNodes(steps)).width + CANVAS_PADDING.left + CANVAS_PADDING.right;
}

/**
 * Size of the canvas that shows `graph` (from buildLineageGraph) at full
 * size with the fitView padding. Never shorter than MIN_CANVAS_HEIGHT, so a
 * two-step chain still has room for the zoom controls.
 */
export function lineageCanvasSize(graph) {
  const width = graph.width + CANVAS_PADDING.left + CANVAS_PADDING.right;
  const height = Math.max(MIN_CANVAS_HEIGHT, graph.height + CANVAS_PADDING.top + CANVAS_PADDING.bottom);
  return { width, height };
}

/**
 * The viewport that fits a chain of `graph.width` × `graph.height` into a
 * canvas of `canvasWidth` × `canvasHeight`, centred inside CANVAS_PADDING.
 * Never above 1 (a short chain stays at full size rather than blowing up),
 * never below `minZoom`.
 */
export function fitLineageViewport(graph, canvasWidth, canvasHeight, minZoom = LINEAGE_MIN_ZOOM) {
  const availableWidth = Math.max(1, canvasWidth - CANVAS_PADDING.left - CANVAS_PADDING.right);
  const availableHeight = Math.max(1, canvasHeight - CANVAS_PADDING.top - CANVAS_PADDING.bottom);
  let zoom = 1;
  if (graph.width > 0) zoom = Math.min(zoom, availableWidth / graph.width);
  if (graph.height > 0) zoom = Math.min(zoom, availableHeight / graph.height);
  zoom = Math.max(minZoom, zoom);
  const x = CANVAS_PADDING.left + (availableWidth - graph.width * zoom) / 2;
  const y = CANVAS_PADDING.top + (availableHeight - graph.height * zoom) / 2;
  return { x: Math.round(x), y: Math.round(y), zoom };
}

/**
 * 'horizontal' when the chain fits the container at full size, else
 * 'vertical' (a narrow detail panel), so nodes never shrink to unreadable.
 * An unmeasured container (width 0) gets 'horizontal'.
 */
export function chooseLineageDirection(containerWidth, contentWidth) {
  if (!containerWidth || containerWidth <= 0) return 'horizontal';
  if (contentWidth <= containerWidth) return 'horizontal';
  return 'vertical';
}

/**
 * Builds React Flow nodes and edges for a linear trace.
 *
 * Left to right, every box sits on one centre line and a break note hangs
 * under its node. Top to bottom, nodes are centred on one vertical line and
 * the next node starts below the note. Positions come from each node's width,
 * with even gaps.
 *
 * Edges join consecutive steps. The edge into a broken step is `broken: true`
 * and carries the "Break" marker (the note itself is on the node). A broken
 * `edge`-kind step is itself a link (an SFTP hop, a webhook), so the edge
 * leaving it is broken too, without a second marker.
 *
 * @param {Array<object>|null|undefined} trace
 * @param {{ direction?: 'horizontal'|'vertical' }} [options]
 * @returns {{ nodes: Array<object>, edges: Array<object>, direction: string, width: number, height: number }}
 */
export function buildLineageGraph(trace, { direction = 'horizontal' } = {}) {
  const steps = Array.isArray(trace) ? trace.filter(isUsableStep) : [];
  const records = describeNodes(steps);
  const vertical = direction === 'vertical';
  const size = vertical ? verticalSize(records) : horizontalSize(records);
  const nodes = [];
  const edges = [];

  let cursor = 0;
  for (const record of records) {
    let position;
    if (vertical) {
      // Centre each node on the widest one, so the edges run straight down.
      position = { x: Math.round((size.width - record.width) / 2), y: cursor };
      cursor += NODE_BOX_HEIGHT + record.calloutHeight + NODE_GAP_Y;
    } else {
      position = { x: cursor, y: 0 };
      cursor += record.width + NODE_GAP_X;
    }

    nodes.push({
      id: nodeIdFor(record.index),
      type: record.type,
      position,
      data: {
        name: record.name,
        displayName: record.displayName,
        kindLabel: record.kindLabel,
        hit: record.hit,
        broken: record.broken,
        note: record.note,
        width: record.width,
        direction: vertical ? 'vertical' : 'horizontal'
      },
      ariaLabel: record.ariaLabel,
      draggable: false,
      connectable: false,
      selectable: false,
      focusable: true
    });

    if (record.index === 0) continue;

    const previous = records[record.index - 1];
    const leavesBrokenLink = previous.broken && previous.type === 'edge';
    const edgeIsBroken = record.broken || leavesBrokenLink;

    edges.push({
      id: `edge-${record.index - 1}-${record.index}`,
      source: nodeIdFor(record.index - 1),
      target: nodeIdFor(record.index),
      type: 'lineage',
      broken: edgeIsBroken,
      data: { broken: edgeIsBroken, marker: record.broken ? 'Break' : '' }
    });
  }

  return { nodes, edges, direction: vertical ? 'vertical' : 'horizontal', width: size.width, height: size.height };
}

/**
 * Plain-text list of the steps for screen readers, one string per step:
 * "signup form (ui)", "enrollInCrm() (code) — broken: Consent check absent on this edge".
 * The caller numbers them (an ordered list).
 */
export function describeLineageSteps(trace) {
  const steps = Array.isArray(trace) ? trace.filter(isUsableStep) : [];
  const lines = [];
  for (const step of steps) {
    const name = step.name ? String(step.name) : 'Unnamed step';
    const kind = normaliseKind(step.kind) || 'code';
    let line = `${name} (${kind})`;
    if (step.broken === true) {
      line += step.caption ? ` — broken: ${step.caption}` : ' — broken';
    }
    lines.push(line);
  }
  return lines;
}

import { describe, it, expect } from 'vitest';
import {
  buildLineageGraph, describeLineageSteps, nodeTypeFor, kindLabelFor,
  nodeWidthFor, displayNameFor, calloutHeightFor, chooseLineageDirection, horizontalContentWidth,
  lineageCanvasSize, fitLineageViewport,
  NODE_MIN_WIDTH, NODE_MAX_WIDTH, NODE_GAP_X, NODE_GAP_Y, NODE_BOX_HEIGHT, CANVAS_PADDING, MIN_CANVAS_HEIGHT
} from '../../src/components/flows/lineageModel.js';

// The shapes /ui/rca and /ui/monitor return (fixtures/rca.js, fixtures/monitor.js).
const CRM_TRACE = [
  { name: 'signup form', kind: 'ui' },
  { name: 'POST /api/auth/register', kind: 'api' },
  { name: 'auth/service.js', kind: 'code', hit: true },
  { name: 'enrollInCrm()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
  { name: 'Segment / Klaviyo', kind: 'processor' }
];

const EXPORT_TRACE = [
  { name: 'orders db', kind: 'datastore' },
  { name: 'export-job.js', kind: 'code', hit: true },
  { name: 'SFTP (plain)', kind: 'edge', broken: true, caption: 'Encryption gap on export edge' },
  { name: 'LogisticsPartner_Delhivery', kind: 'processor' }
];

// The owner's screenshot of 2026-12-02: long route, file and Schema.table names.
const CART_TRACE = [
  { name: 'POST /cart_v3/sspl_usercart/add_edit_delete_CPID', kind: 'api' },
  { name: 'ssplusercartModel.php', kind: 'code' },
  { name: 'ShoppingCart.tblCartPatient', kind: 'datastore', broken: true, caption: 'No encryption control on this data path' }
];

describe('lineageModel: node sizes', () => {
  it('sizes a node to its name between the minimum and maximum width', () => {
    expect(nodeWidthFor('orders db')).toBe(NODE_MIN_WIDTH);
    expect(nodeWidthFor('ShoppingCart.tblCartPatient')).toBeGreaterThan(NODE_MIN_WIDTH);
    expect(nodeWidthFor('ShoppingCart.tblCartPatient')).toBeLessThan(NODE_MAX_WIDTH);
    // Too long for one line: the widest node, the name wraps to two lines.
    expect(nodeWidthFor('POST /cart_v3/sspl_usercart/add_edit_delete_CPID')).toBe(NODE_MAX_WIDTH);
    expect(NODE_MIN_WIDTH).toBe(180);
    expect(NODE_MAX_WIDTH).toBe(280);
  });

  it('keeps the start and end of a path too long for two lines, and leaves other names whole', () => {
    const longPath = 'src/modules/checkout/payments/providers/razorpay/webhooks/RazorpayWebhookHandler.php';
    const shown = displayNameFor(longPath);
    expect(shown.length).toBeLessThan(longPath.length);
    expect(shown).toContain('…');
    expect(shown.startsWith('src/modules/')).toBe(true);
    expect(shown.endsWith('RazorpayWebhookHandler.php')).toBe(true);
    expect(displayNameFor('POST /cart_v3/sspl_usercart/add_edit_delete_CPID')).toBe('POST /cart_v3/sspl_usercart/add_edit_delete_CPID');
    const longWords = 'A very long processor name without any path separators in it at all, really';
    expect(displayNameFor(longWords)).toBe(longWords);
  });

  it('gives the break callout a height that grows with the note, and none without one', () => {
    expect(calloutHeightFor('', 220)).toBe(0);
    const short = calloutHeightFor('Broken here', 220);
    const long = calloutHeightFor('Shared with the lab before a data processing agreement is signed', 220);
    expect(short).toBeGreaterThan(0);
    expect(long).toBeGreaterThan(short);
  });
});

describe('lineageModel: buildLineageGraph', () => {
  it('lays the steps out left to right with even gaps between their widths', () => {
    const { nodes, direction, width, height } = buildLineageGraph(CART_TRACE);
    expect(direction).toBe('horizontal');
    expect(nodes).toHaveLength(3);
    let expectedX = 0;
    for (const node of nodes) {
      expect(node.position).toEqual({ x: expectedX, y: 0 });
      expectedX += node.data.width + NODE_GAP_X;
    }
    expect(width).toBe(expectedX - NODE_GAP_X);
    // The box row plus the callout hanging under the broken node.
    expect(height).toBe(NODE_BOX_HEIGHT + calloutHeightFor(CART_TRACE[2].caption, nodes[2].data.width));
    expect(new Set(nodes.map((node) => node.id)).size).toBe(3);
  });

  it('lays the steps out top to bottom, centred on one line, below any callout', () => {
    const { nodes, direction, width } = buildLineageGraph(CART_TRACE, { direction: 'vertical' });
    expect(direction).toBe('vertical');
    expect(width).toBe(NODE_MAX_WIDTH);
    for (const node of nodes) {
      expect(node.data.direction).toBe('vertical');
      // Centred: every node's middle is on the same vertical line (to the pixel).
      expect(Math.abs(node.position.x + node.data.width / 2 - width / 2)).toBeLessThanOrEqual(1);
    }
    expect(nodes[1].position.y).toBe(NODE_BOX_HEIGHT + NODE_GAP_Y);
    expect(nodes[2].position.y).toBe(2 * (NODE_BOX_HEIGHT + NODE_GAP_Y));

    // The next node starts below the broken node's callout.
    const { nodes: exportNodes } = buildLineageGraph(EXPORT_TRACE, { direction: 'vertical' });
    const brokenNode = exportNodes[2];
    const callout = calloutHeightFor('Encryption gap on export edge', brokenNode.data.width);
    expect(exportNodes[3].position.y).toBe(brokenNode.position.y + NODE_BOX_HEIGHT + callout + NODE_GAP_Y);
  });

  it('types each node from its kind and carries the display data', () => {
    const { nodes } = buildLineageGraph(CRM_TRACE);
    expect(nodes.map((node) => node.type)).toEqual(['ui', 'api', 'code', 'code', 'processor']);
    expect(nodes[3].data).toEqual({
      name: 'enrollInCrm()',
      displayName: 'enrollInCrm()',
      kindLabel: 'Code',
      hit: false,
      broken: true,
      note: 'Consent check absent on this edge',
      width: NODE_MIN_WIDTH,
      direction: 'horizontal'
    });
    expect(nodes[2].data.hit).toBe(true);
    expect(nodes[0].data.kindLabel).toBe('UI');
  });

  it('attaches the break note once, to the broken node, and marks its edge with "Break" only', () => {
    const { nodes, edges } = buildLineageGraph(CART_TRACE);
    const notes = nodes.filter((node) => node.data.note);
    expect(notes).toHaveLength(1);
    expect(notes[0].id).toBe('step-2');
    expect(notes[0].data.note).toBe('No encryption control on this data path');
    for (const edge of edges) {
      expect(JSON.stringify(edge)).not.toContain('No encryption control');
      expect('label' in edge).toBe(false);
    }
    expect(edges.map((edge) => edge.data.marker)).toEqual(['', 'Break']);

    // A broken step with no caption still says it broke.
    const { nodes: bare } = buildLineageGraph([{ name: 'a', kind: 'code' }, { name: 'b', kind: 'code', broken: true }]);
    expect(bare[1].data.note).toBe('Broken here');
  });

  it('makes the nodes read-only but keyboard focusable with an aria-label', () => {
    const { nodes } = buildLineageGraph(CRM_TRACE);
    for (const node of nodes) {
      expect(node.draggable).toBe(false);
      expect(node.connectable).toBe(false);
      expect(node.focusable).toBe(true);
      expect(node.ariaLabel).toMatch(/^Step \d+: /);
    }
    expect(nodes[3].ariaLabel).toBe('Step 4: enrollInCrm(), Code, broken: Consent check absent on this edge');
  });

  it('joins consecutive steps and marks the edge into the broken step', () => {
    const { nodes, edges } = buildLineageGraph(CRM_TRACE);
    expect(edges).toHaveLength(4);
    for (let index = 0; index < edges.length; index += 1) {
      expect(edges[index].source).toBe(nodes[index].id);
      expect(edges[index].target).toBe(nodes[index + 1].id);
      expect(edges[index].type).toBe('lineage');
    }
    expect(edges.map((edge) => edge.broken)).toEqual([false, false, true, false]);
    expect(edges[2].data.marker).toBe('Break');
    expect(edges[0].data.marker).toBe('');
  });

  it('treats a broken edge-kind step as a broken link on both sides, marked once', () => {
    const { edges } = buildLineageGraph(EXPORT_TRACE);
    expect(edges.map((edge) => edge.broken)).toEqual([false, true, true]);
    expect(edges.map((edge) => edge.data.marker)).toEqual(['', 'Break', '']);
  });

  it('draws unknown kinds as code but keeps their word as the label; a vendor draws as a processor', () => {
    expect(nodeTypeFor('file')).toBe('code');
    expect(nodeTypeFor('saas')).toBe('code');
    expect(nodeTypeFor(undefined)).toBe('code');
    expect(nodeTypeFor('db')).toBe('datastore');
    expect(nodeTypeFor('Processor')).toBe('processor');
    expect(nodeTypeFor('vendor')).toBe('processor');
    expect(kindLabelFor('vendor')).toBe('Vendor');
    expect(kindLabelFor('file')).toBe('File');
    expect(kindLabelFor(undefined)).toBe('Code');
    expect(kindLabelFor('datastore')).toBe('Data store');
  });

  it('returns an empty graph for an empty or missing trace', () => {
    for (const trace of [[], undefined, null]) {
      const graph = buildLineageGraph(trace);
      expect(graph.nodes).toEqual([]);
      expect(graph.edges).toEqual([]);
      expect(graph.width).toBe(0);
      expect(graph.height).toBe(0);
    }
  });

  it('gives a single step no edges', () => {
    const { nodes, edges } = buildLineageGraph([{ name: 'orders db', kind: 'datastore' }]);
    expect(nodes).toHaveLength(1);
    expect(edges).toEqual([]);
  });

  it('does not change the trace it was given', () => {
    const trace = structuredClone(CRM_TRACE);
    buildLineageGraph(trace);
    expect(trace).toEqual(CRM_TRACE);
  });
});

describe('lineageModel: direction and fit', () => {
  it('runs left to right when the chain fits the container at full size, else top to bottom', () => {
    const needed = horizontalContentWidth(CART_TRACE);
    expect(needed).toBe(buildLineageGraph(CART_TRACE).width + CANVAS_PADDING.left + CANVAS_PADDING.right);
    // The Root cause detail panel (about 520px) is too narrow for this chain.
    expect(chooseLineageDirection(520, needed)).toBe('vertical');
    // The "Open larger" dialog at 1440 is wide enough.
    expect(chooseLineageDirection(1296, needed)).toBe('horizontal');
    expect(chooseLineageDirection(needed, needed)).toBe('horizontal');
    // Not measured yet.
    expect(chooseLineageDirection(0, needed)).toBe('horizontal');
  });

  it('sizes the canvas to the chain plus padding, never below the minimum height', () => {
    const vertical = buildLineageGraph(CART_TRACE, { direction: 'vertical' });
    expect(lineageCanvasSize(vertical)).toEqual({
      width: vertical.width + CANVAS_PADDING.left + CANVAS_PADDING.right,
      height: vertical.height + CANVAS_PADDING.top + CANVAS_PADDING.bottom
    });
    const single = buildLineageGraph([{ name: 'orders db', kind: 'datastore' }]);
    expect(lineageCanvasSize(single).height).toBe(MIN_CANVAS_HEIGHT);
  });

  it('fits at full size when there is room (never zooms in) and zooms out to fit a wide chain', () => {
    const graph = { width: 600, height: 100 };
    const roomy = fitLineageViewport(graph, 1200, 400);
    expect(roomy.zoom).toBe(1);
    // Centred inside the padding.
    expect(roomy.x).toBe(CANVAS_PADDING.left + Math.round((1200 - CANVAS_PADDING.left - CANVAS_PADDING.right - 600) / 2));

    const tight = fitLineageViewport({ width: 2000, height: 100 }, 1064, 400);
    expect(tight.zoom).toBeCloseTo(1000 / 2000, 5);
    expect(fitLineageViewport({ width: 20000, height: 100 }, 1064, 400).zoom).toBe(0.4);
  });
});

describe('lineageModel: describeLineageSteps', () => {
  it('writes one line per step with the broken note', () => {
    expect(describeLineageSteps(CRM_TRACE)).toEqual([
      'signup form (ui)',
      'POST /api/auth/register (api)',
      'auth/service.js (code)',
      'enrollInCrm() (code) — broken: Consent check absent on this edge',
      'Segment / Klaviyo (processor)'
    ]);
  });
});

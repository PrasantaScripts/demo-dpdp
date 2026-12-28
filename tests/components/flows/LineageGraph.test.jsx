import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { LineageGraph } from '../../../src/components/flows/LineageGraph.jsx';
import { decorateEdges } from '../../../src/components/flows/LineageGraphCanvas.jsx';
import { buildLineageGraph, lineageCanvasSize } from '../../../src/components/flows/lineageModel.js';

// React Flow renders in jsdom (with the ResizeObserver polyfill from
// tests/setup.js), but it cannot measure nodes there: nodes stay
// visibility:hidden and edges are never drawn. So this file checks the nodes,
// controls and screen-reader list in the DOM, and the edge styling through
// decorateEdges; the layout itself is covered by tests/unit/lineageModel.test.js.

const CRM_TRACE = [
  { name: 'signup form', kind: 'ui' },
  { name: 'POST /api/auth/register', kind: 'api' },
  { name: 'auth/service.js', kind: 'code', hit: true },
  { name: 'enrollInCrm()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
  { name: 'Segment / Klaviyo', kind: 'processor' }
];

afterEach(() => cleanup());

describe('LineageGraph', () => {
  it('says so when there is no lineage', () => {
    render(<MemoryRouter><LineageGraph trace={[]} /></MemoryRouter>);
    expect(screen.getByText('No lineage recorded for this item.')).toBeTruthy();
    // And where to go next (R-25).
    expect(screen.getByRole('link', { name: 'Open analysis runs' }).getAttribute('href')).toBe('/settings/analysis-runs');
  });

  it('shows a skeleton the height of the chain, then the lazily loaded canvas', async () => {
    const expectedHeight = lineageCanvasSize(buildLineageGraph(CRM_TRACE)).height;
    const { container } = render(<LineageGraph trace={CRM_TRACE} />);
    const skeleton = screen.getByRole('status', { name: 'Loading lineage graph' });
    expect(skeleton.style.height).toBe(`${expectedHeight}px`);

    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });
    expect(screen.queryByRole('status', { name: 'Loading lineage graph' })).toBeNull();
    // jsdom has no layout (width 0), so the chain runs left to right at full size.
    const frame = container.querySelector('.lineage-graph');
    expect(frame.style.height).toBe(`${expectedHeight}px`);
    expect(frame.getAttribute('data-direction')).toBe('horizontal');
  });

  it('caps a tall chain at maxHeight and lets it scroll, and follows a forced direction', async () => {
    const { container } = render(<LineageGraph trace={CRM_TRACE} direction="vertical" maxHeight={300} />);
    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });
    const frame = container.querySelector('.lineage-graph');
    expect(frame.getAttribute('data-direction')).toBe('vertical');
    expect(frame.style.height).toBe('300px');
    const fullHeight = lineageCanvasSize(buildLineageGraph(CRM_TRACE, { direction: 'vertical' })).height;
    expect(frame.firstElementChild.nextElementSibling.style.height).toBe(`${fullHeight}px`);
    expect(frame.className).toContain('overflow-y-auto');
  });

  it('sizes the frame to the chain when asked (the "Open larger" dialog)', async () => {
    const { container } = render(<LineageGraph trace={CRM_TRACE} direction="horizontal" sizeToContent maxWidth="90vw" />);
    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });
    const frame = container.querySelector('.lineage-graph');
    expect(frame.style.width).toBe(`${lineageCanvasSize(buildLineageGraph(CRM_TRACE)).width}px`);
    expect(frame.style.maxWidth).toBe('90vw');
  });

  it('renders typed, labelled nodes with the broken step in critical and its note', async () => {
    const { container } = render(<LineageGraph trace={CRM_TRACE} />);
    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });

    const nodes = container.querySelectorAll('.react-flow__node');
    expect(nodes).toHaveLength(5);
    expect(nodes[0].className).toContain('react-flow__node-ui');
    expect(nodes[4].className).toContain('react-flow__node-processor');
    expect(nodes[3].getAttribute('aria-label')).toBe('Step 4: enrollInCrm(), Code, broken: Consent check absent on this edge');

    const brokenBox = nodes[3].querySelector('[data-broken="true"]');
    expect(brokenBox.className).toContain('border-critical');
    expect(nodes[2].querySelector('.border-primary')).not.toBeNull();

    // The kind is a tag; the full name is the box's title.
    expect(nodes[1].textContent).toContain('API');
    expect(nodes[1].querySelector('[title="POST /api/auth/register"]')).not.toBeNull();

    // The break note shows once in the whole graph, on the broken node.
    expect(nodes[3].textContent).toContain('Consent check absent on this edge');
    const graph = container.querySelector('.react-flow');
    const noteCount = graph.textContent.split('Consent check absent on this edge').length - 1;
    expect(noteCount).toBe(1);
  });

  it('keeps a long route whole in the DOM, with break points after its separators', async () => {
    const trace = [
      { name: 'POST /cart_v3/sspl_usercart/add_edit_delete_CPID', kind: 'api' },
      { name: 'ShoppingCart.tblCartPatient', kind: 'datastore', broken: true, caption: 'No encryption control on this data path' }
    ];
    const { container } = render(<LineageGraph trace={trace} />);
    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });
    const nodes = container.querySelectorAll('.react-flow__node');
    expect(nodes[0].textContent).toContain('POST /cart_v3/sspl_usercart/add_edit_delete_CPID');
    expect(nodes[0].querySelectorAll('wbr').length).toBeGreaterThan(3);
    expect(nodes[1].textContent).toContain('Data store');
  });

  it('is read-only, has zoom controls and no third-party attribution link', async () => {
    const { container } = render(<LineageGraph trace={CRM_TRACE} />);
    await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });

    expect(container.querySelector('.react-flow__controls')).not.toBeNull();
    expect(container.querySelector('.react-flow__controls-zoomin')).not.toBeNull();
    expect(container.querySelector('.react-flow__controls-zoomout')).not.toBeNull();
    expect(container.querySelector('.react-flow__controls-fitview')).not.toBeNull();
    expect(container.querySelector('.react-flow__controls-interactive')).toBeNull();
    expect(container.querySelector('.react-flow__minimap')).toBeNull();
    expect(container.querySelector('.react-flow__attribution')).toBeNull();
    expect(container.querySelector('a[href]')).toBeNull();
    for (const node of container.querySelectorAll('.react-flow__node')) {
      expect(node.className).not.toContain('draggable');
      expect(node.className).not.toContain('selectable');
    }
  });

  it('lists every step as text for screen readers', async () => {
    render(<LineageGraph trace={CRM_TRACE} />);
    const stepList = await screen.findByRole('list', { name: 'Lineage steps' }, { timeout: 5000 });
    const items = stepList.querySelectorAll('li');
    expect(items).toHaveLength(5);
    expect(items[0].textContent).toBe('1. signup form (ui)');
    expect(items[3].textContent).toBe('4. enrollInCrm() (code) — broken: Consent check absent on this edge');
  });

  it('styles the broken edge dashed critical with a "Break" marker and no note, and leaves the rest plain', () => {
    const edges = decorateEdges(buildLineageGraph(CRM_TRACE).edges);
    expect(edges[2].className).toBe('is-broken');
    expect(edges[2].type).toBe('lineage');
    expect(edges[2].data.marker).toBe('Break');
    expect(edges[2].markerEnd.color).toContain('--critical');
    // The note is on the node, not drawn over the edge.
    expect('label' in edges[2]).toBe(false);
    expect(edges[0].className).toBeUndefined();
    expect(edges[0].data.marker).toBe('');
    expect('label' in edges[0]).toBe(false);
  });
});

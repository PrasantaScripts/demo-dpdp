// Where the Consent record vault sits on the Monitor page.
//
// The rest of Monitor is drawn from an analysis run. Without one, the page
// still shows every panel, with zeros, under a "No analysis run yet" note.
// The vault is not part of that: it reads the consent tables, so it has
// something to show from the first consent onwards. It sits in the right
// column, between "Vendors & contracts" and "Graph validation".
//
// Phase 4 (docs/SCREEN_SPECS.md §2, owner decision D-10): the figures with no
// real source (DSARs, opt-in rate, screen drop-off) read "Not measured yet",
// and active consents / withdrawals come from the vault's own summary.
//
// T-VAULT-81, T-VAULT-82, T-VAULT-111, T-MONITOR-01, T-MONITOR-02.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TooltipProvider } from '../src/components/primitives/tooltip.jsx';

let uiData = null;

vi.mock('../src/hooks/useUiData.js', () => ({
  useUiData: () => ({ data: uiData, loading: false, error: '', retry: () => {} })
}));
vi.mock('../src/hooks/usePageMeta.js', () => ({ usePageMeta: () => {} }));
// The vault card reads the application from the shell's session.
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({
    session: { currentAppId: 'app-1', appList: [{ id: 'app-1', name: 'Electronics market' }] }
  })
}));
vi.mock('../src/api/consent.api.js', () => ({
  consentSummary: vi.fn(async () => ({
    total_consents: 5,
    applications: [{ id: 'app-1', name: 'Electronics market' }],
    purposes: [{ purpose_key: 'kyc_verification', title: 'KYC verification', count: 3, withdrawn: 1, pii_types: [], retention_text: '' }],
    pii_cloud: [{ pii_type: 'AadhaarNumber', category: 'Government ID', count: 3 }]
  })),
  principalSearch: vi.fn(async () => []),
  purposePrincipals: vi.fn(async () => ({ events: [] })),
  piiPrincipals: vi.fn(async () => ({ events: [] }))
}));

const { MonitorPage } = await import('../src/features/monitor/MonitorPage.jsx');
// The shape the endpoint really returns, rather than a hand-made stub.
const { MONITOR } = await import('../src/fixtures/monitor.js');

let container;
let root;

async function render() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  // Monitor's figures are router links and its dates have tooltips, so it
  // needs the router and the tooltip provider the app shell gives it.
  await act(async () => {
    root.render(<MemoryRouter><TooltipProvider><MonitorPage /></TooltipProvider></MemoryRouter>);
  });
  await act(async () => { await Promise.resolve(); });
}

const text = () => container.textContent;
const panelTitles = () => [...container.querySelectorAll('section > header h2')].map((el) => el.textContent);

beforeEach(() => { uiData = null; });
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  container?.remove();
});

describe('Monitor page — where the vault sits', () => {
  it('T-VAULT-81 the vault shows even when no analysis run has been pushed', async () => {
    uiData = null;
    await render();

    // A note says why the analysis numbers are zero.
    expect(text()).toContain('No analysis run yet');
    // And the vault is there anyway, with real numbers.
    expect(text()).toContain('Consent record vault');
    expect(text()).toContain('KYC verification');
    expect(text()).toContain('5');
  });

  it('T-VAULT-82 it is still there once a run exists', async () => {
    uiData = MONITOR;
    await render();

    expect(text()).toContain('Consent record vault');
    expect(text()).not.toContain('No analysis run yet');
  });

  it('T-MONITOR-01 without an analysis run every card is still shown, with zeros', async () => {
    uiData = null;
    await render();

    const tiles = [...container.querySelectorAll('[data-metric]')];
    const labelOf = (tile) => tile.querySelector('span').textContent;
    expect(tiles.map(labelOf)).toEqual([
      'Compliance score', 'Open violations', 'DSARs (open / overdue)', 'Consent opt-in rate',
      'DPIA coverage', 'Active consents', 'Withdrawals', 'Screen drop-off'
    ]);
    // The run's figures are zero; the ones with no real source say so (D-10);
    // the vault's figures are the vault's own (5 consents, 1 withdrawal).
    const values = tiles.map((tile) => tile.textContent.slice(labelOf(tile).length));
    expect(values[0]).toMatch(/^0%/);
    expect(values[1]).toMatch(/^0/);
    expect(values[2]).toMatch(/^Not measured yet/);
    expect(values[3]).toMatch(/^Not measured yet/);
    expect(values[4]).toMatch(/^0\/0/);
    expect(values[5]).toMatch(/^5/);
    expect(values[6]).toMatch(/^1/);
    expect(values[7]).toMatch(/^Not measured yet/);

    for (const title of ['Needs attention', 'DPIA — residual risk', 'Consent notices',
      'Breach notice template', 'DSAR SLA', 'Vendors & contracts', 'Graph validation']) {
      expect(panelTitles()).toContain(title);
    }
    expect(text()).toContain('0 open');
    expect(text()).toContain('No open violations.');
    expect(container.querySelector('[role="img"][aria-label="0/0"]')).toBeTruthy();
  });

  it('T-MONITOR-02 the vault sits between "Vendors & contracts" and "Graph validation"', async () => {
    for (const data of [null, MONITOR]) {
      uiData = data;
      await render();
      const titles = panelTitles();
      const vendors = titles.indexOf('Vendors & contracts');
      const vault = titles.indexOf('Consent record vault');
      const graph = titles.indexOf('Graph validation');
      expect(vendors).toBeGreaterThanOrEqual(0);
      expect(vault).toBe(vendors + 1);
      expect(graph).toBe(vault + 1);
      await act(async () => { root.unmount(); });
      container.remove();
    }
    root = null;
  });

  it('T-VAULT-111 the vault card links to the full Consent vault page', async () => {
    uiData = MONITOR;
    await render();

    const vaultPanel = container.querySelector('#consent-vault');
    const link = [...vaultPanel.querySelectorAll('a')].find((anchor) => anchor.textContent.includes('Open vault'));
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/vault');
  });
});

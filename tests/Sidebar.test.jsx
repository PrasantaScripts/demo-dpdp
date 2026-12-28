// The sidebar after the redesign (replaces Rail.test.jsx). Owner decision D-02
// (2026-11-27): every module is enabled by default; a deployment can lock
// modules through deployment-config.js, and locked ones stay clickable.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TooltipProvider } from '../src/components/primitives/tooltip.jsx';
import { resetDeploymentConfigForTests } from '../src/config/deploymentConfig.js';

vi.mock('../src/api/ui.api.js', () => ({
  getShell: vi.fn(async () => ({ counts: { dsar: 4, rca: 2, screens: 1, notices: 0, vendors: 0 }, graph: { run_id: 'run-1', scanned_on: '2026-11-20' } }))
}));
vi.mock('../src/components/layout/ApplicationSwitcher.jsx', () => ({ ApplicationSwitcher: () => null }));
vi.mock('../src/components/flows/HelpMenu.jsx', () => ({ HelpMenu: () => <button type="button">Help</button> }));

const { Sidebar } = await import('../src/components/layout/Sidebar.jsx');

function makeStore() {
  return configureStore({
    reducer: {
      auth: () => ({ user: { id: 'u1' }, organization: { name: 'Example Retail Pvt Ltd' } }),
      session: () => ({ currentAppId: 'app-1', appList: [], loaded: true })
    }
  });
}

function renderSidebar({ collapsed = false, inSheet = false } = {}) {
  return render(
    <Provider store={makeStore()}>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/monitor']}>
          <Sidebar collapsed={collapsed} inSheet={inSheet} onToggleCollapsed={() => {}} />
        </MemoryRouter>
      </TooltipProvider>
    </Provider>
  );
}

afterEach(() => {
  cleanup();
  delete window.__DPDP_DEPLOYMENT__;
  resetDeploymentConfigForTests();
});

const MODULE_LABELS = ['Monitor', 'DSAR desk', 'Consent manager', 'Consent vault', 'Vendor desk', 'Notice design', 'RoPA register', 'Clause ↔ Control', 'Root cause'];

describe('Sidebar', () => {
  it('T-VAULT-95 "Consent vault" has its own entry under Requests, right after Consent manager', async () => {
    renderSidebar();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const vault = within(nav).getByRole('link', { name: /^Consent vault/ });
    expect(vault.getAttribute('href')).toBe('/vault');

    const links = within(nav).getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(links.indexOf('/vault')).toBe(links.indexOf('/consent') + 1);

    const { moduleForPath } = await import('../src/config/modules.js');
    expect(moduleForPath('/vault').id).toBe('vault');
    expect(moduleForPath('/vault').group).toBe('requests');
  });

  it('TC-LOCK-03 with the default config every module is a working link, grouped', async () => {
    renderSidebar();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    for (const label of MODULE_LABELS) {
      const link = within(nav).getByRole('link', { name: new RegExp(`^${label}`) });
      expect(link.getAttribute('data-locked')).toBeNull();
    }
    for (const group of ['Overview', 'Requests', 'Governance', 'Investigate']) {
      expect(within(nav).getByRole('button', { name: group })).toBeTruthy();
    }
    expect(within(nav).getByRole('link', { name: /^Settings/ })).toBeTruthy();
  });

  it('shows count badges from /ui/shell, and none for a zero count', async () => {
    renderSidebar();
    expect(await screen.findByLabelText('4 open')).toBeTruthy();
    expect(screen.getByLabelText('2 open')).toBeTruthy();
    expect(screen.getByLabelText('1 open')).toBeTruthy();
    const notices = screen.getByRole('link', { name: /^Notice design/ });
    expect(within(notices).queryByLabelText(/open$/)).toBeNull();
  });

  it('marks the current page', async () => {
    renderSidebar();
    expect(screen.getByRole('link', { name: /^Monitor/ }).getAttribute('aria-current')).toBe('page');
  });

  it('TC-LOCK-01 a module the deployment disables shows a lock and stays clickable, with no count', async () => {
    window.__DPDP_DEPLOYMENT__ = { enabledModules: ['monitor', 'consent', 'notices'] };
    resetDeploymentConfigForTests();
    renderSidebar();
    const dsar = screen.getByRole('link', { name: /^DSAR desk/ });
    expect(dsar.getAttribute('data-locked')).toBe('true');
    expect(dsar.getAttribute('href')).toBe('/dsar');
    expect(within(dsar).getByLabelText('Not enabled')).toBeTruthy();
    expect(within(dsar).queryByLabelText(/open$/)).toBeNull();
    expect(screen.getByRole('link', { name: /^Monitor/ }).getAttribute('data-locked')).toBeNull();
  });

  it('collapses to icons with the labels still available to assistive tech', async () => {
    renderSidebar({ collapsed: true });
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Overview' })).toBeNull();
    for (const label of [...MODULE_LABELS, 'Settings']) {
      expect(screen.getByRole('link', { name: label })).toBeTruthy();
    }
  });

  it('in the phone navigation sheet shows full labels and no collapse toggle', async () => {
    renderSidebar({ inSheet: true });
    expect(screen.queryByRole('button', { name: /sidebar$/ })).toBeNull();
    for (const label of MODULE_LABELS) {
      expect(screen.getByRole('link', { name: new RegExp(`^${label}`) })).toBeTruthy();
    }
  });
});

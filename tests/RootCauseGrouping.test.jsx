// Root cause grouped by clause by default (owner decision Q10, 2026-11-28):
// incidents under their primary (first) clause, "No clause" last, and a
// "Group by" control in the table's View menu synced to ?group= (none needed
// for the default, ?group=none to turn it off).
//
// TC-GROUP-02.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));
vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));

let page;
vi.mock('../src/api/ui.api.js', () => ({ getPage: vi.fn(async () => page), getShell: vi.fn(async () => null) }));

const { RcaPage } = await import('../src/features/rca/RcaPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

function incident(id, clauses, severity = 'high') {
  return {
    id, ref: `REF-${id}`, title: `Finding ${id}`, severity, kind: 'Violation', app: 'apnaMarket', status_line: 'Remediation in progress',
    detected: 'detected 2026-07-21 · reported by Graph validation', clauses, pii: [], trace: [], lineages: [], triage: { status: 'open' }
  };
}

let location;
function LocationProbe() {
  location = useLocation();
  return null;
}

let userCount = 0;
function renderRca(route = '/rca') {
  userCount += 1;
  const store = configureStore({
    reducer: { auth: () => ({ user: { id: `group-${userCount}`, roles: [{ role: 'SupportAgent' }] } }), session: () => ({ currentAppId: 'app-1', appList: [] }) }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TooltipProvider><RcaPage /></TooltipProvider>
        <LocationProbe />
      </MemoryRouter>
    </Provider>
  );
}

function groupHeaders() {
  return [...document.querySelectorAll('[data-table-id="rca.incidents"] tr[data-group-row]')].map((row) => row.textContent);
}

beforeEach(() => {
  window.localStorage.clear();
  page = {
    crumb: 'Breach & violation analysis',
    incidents: [
      incident('INC-1', ['S.6(1)', 'S.8(2)']),
      incident('INC-2', ['8(5)']),
      incident('INC-3', [], 'medium'),
      incident('INC-4', ['S.6(1)'], 'low')
    ]
  };
});
afterEach(cleanup);

describe('Root cause grouping', () => {
  it('TC-GROUP-02 groups by the primary clause by default, with the formatted clause and count; "No clause" last', async () => {
    renderRca();
    await waitFor(() => expect(groupHeaders().length).toBeGreaterThan(0));
    // "8(5)" is written S.8(5) by formatClause; INC-1 sits under its first clause only.
    expect(groupHeaders()).toEqual(['S.6(1)2', 'S.8(5)1', 'No clause1']);
    expect(location.search).not.toContain('group=');
  });

  it('TC-GROUP-02 the View menu\'s Group by switches grouping and writes ?group=, with none for off and no parameter for Clause', async () => {
    const user = userEvent.setup();
    renderRca();
    await waitFor(() => expect(groupHeaders().length).toBeGreaterThan(0));
    await user.click(screen.getByRole('button', { name: 'View' }));
    const groupBy = screen.getByRole('radiogroup', { name: 'Group by' });
    expect(within(groupBy).getByRole('radio', { name: 'Clause' }).getAttribute('aria-checked')).toBe('true');

    await user.click(within(groupBy).getByRole('radio', { name: 'None' }));
    await waitFor(() => expect(groupHeaders()).toEqual([]));
    expect(new URLSearchParams(location.search).get('group')).toBe('none');

    await user.click(within(groupBy).getByRole('radio', { name: 'Application' }));
    await waitFor(() => expect(groupHeaders()).toEqual(['apnaMarket4']));
    expect(new URLSearchParams(location.search).get('group')).toBe('application');

    await user.click(within(groupBy).getByRole('radio', { name: 'Clause' }));
    await waitFor(() => expect(groupHeaders()).toEqual(['S.6(1)2', 'S.8(5)1', 'No clause1']));
    expect(location.search).not.toContain('group=');
  });

  it('TC-GROUP-02 a link with ?group=none opens ungrouped', async () => {
    renderRca('/rca?group=none');
    await waitFor(() => expect(document.querySelectorAll('[data-table-id="rca.incidents"] tr[data-row-id]').length).toBe(4));
    expect(groupHeaders()).toEqual([]);
  });
});

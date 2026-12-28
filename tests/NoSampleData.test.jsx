// 2026-11-12: (1) a page refresh keeps you signed in; (3) no sample data —
// the graph line, the application switcher and the DSAR desk show what is really there.
// (2), Notice design without an application, is in NoticesPage.test.jsx.
// The server side is T-REAL-01 .. T-REAL-04 and T-AUTH-10 .. T-AUTH-12.
//
// T-REAL-10 .. T-REAL-16.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// --- mocks ------------------------------------------------------------------
let refreshWorks = true;
vi.mock('../src/api/client.js', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
  // POST /auth/refresh with the httpOnly cookie.
  refreshSession: vi.fn(async () => {
    if (!refreshWorks) throw new Error('401');
    return { access_token: 'restored-access', refresh_token: 'restored-refresh' };
  })
}));
vi.mock('../src/api/auth.api.js', () => ({
  fetchMe: vi.fn(async () => ({ user: { id: 'u1', name: 'Asha Verma', roles: [{ role: 'OrgAdmin' }], permissions: [] }, organization: { name: 'Acme' } })),
  logout: vi.fn(),
  changeMyPassword: vi.fn()
}));
let appState = { current: null, list: [] };
vi.mock('../src/hooks/useCurrentApp.js', () => ({
  useCurrentApp: () => [appState.current, vi.fn(), appState.list]
}));
let dsarPage;
vi.mock('../src/api/ui.api.js', () => ({
  getPage: vi.fn(async () => dsarPage),
  getShell: vi.fn(async () => null)
}));

const clientApi = await import('../src/api/client.js');
const { store, clearSession, setSession } = await import('../src/app/store.js');
const { RequireAuth } = await import('../src/app/RequireAuth.jsx');
const { ApplicationSwitcher } = await import('../src/components/layout/ApplicationSwitcher.jsx');
const { graphLine } = await import('../src/lib/graphLine.js');
const { DsarPage } = await import('../src/features/dsar/DsarPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

let container;
let root;
let currentPath = '';
function LocationProbe() {
  currentPath = useLocation().pathname;
  return null;
}

async function settle() {
  for (let i = 0; i < 5; i += 1) await act(async () => { await Promise.resolve(); });
}

async function renderAt(path, element) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <LocationProbe />
          {element}
        </MemoryRouter>
      </Provider>
    );
  });
  await settle();
}

const appRoutes = (
  <Routes>
    <Route path="/login" element={<div>sign-in page</div>} />
    <Route element={<RequireAuth />}>
      <Route path="/monitor" element={<div>the app</div>} />
    </Route>
  </Routes>
);

beforeEach(() => {
  vi.clearAllMocks();
  refreshWorks = true;
  appState = { current: null, list: [] };
  store.dispatch(clearSession());
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  document.body.innerHTML = '';
});

describe('Staying signed in through a page refresh', () => {
  it('T-REAL-10 after a refresh (no token in memory) the session comes back from the cookie, asked for once', async () => {
    await renderAt('/monitor', appRoutes);
    expect(currentPath).toBe('/monitor');
    expect(document.body.textContent).toContain('the app');
    expect(clientApi.refreshSession).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.accessToken).toBe('restored-access');
    expect(store.getState().auth.user.name).toBe('Asha Verma');
  });

  it('T-REAL-11 no valid cookie (signed out, or expired): the sign-in page', async () => {
    refreshWorks = false;
    await renderAt('/monitor', appRoutes);
    expect(currentPath).toBe('/login');
    expect(document.body.textContent).toContain('sign-in page');
  });

  it('T-REAL-12 already signed in: nothing is asked', async () => {
    store.dispatch(setSession({ access_token: 'a', refresh_token: 'r', user: { id: 'u1', roles: [] } }));
    await renderAt('/monitor', appRoutes);
    expect(document.body.textContent).toContain('the app');
    expect(clientApi.refreshSession).not.toHaveBeenCalled();
  });
});

describe('No sample data', () => {
  it('T-REAL-13 the graph line: no made-up node or edge numbers', () => {
    expect(graphLine(null)).toBe('No analysis run yet');
    expect(graphLine({ graph_nodes: null, graph_edges: null, scanned_on: null, run_id: null })).toBe('No analysis run yet');
    expect(graphLine({ graph_nodes: null, graph_edges: null, scanned_on: '2026-11-12', run_id: 'r1' })).toBe('analysis · scanned 2026-11-12');
    expect(graphLine({ graph_nodes: 40, graph_edges: 90, scanned_on: '2026-11-12', run_id: 'r1' })).toBe('graph · 40 nodes / 90 edges · scanned 2026-11-12');
  });

  it('T-REAL-14 the application switcher: no "E-Commerce"; with no application it says so', async () => {
    await renderAt('/', <ApplicationSwitcher />);
    expect(document.body.textContent).not.toMatch(/e-commerce/i);
    expect(document.body.textContent).toContain('No application yet');
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';

    appState = { current: { id: 'a1', name: 'apnaMarket', key: 'apnamarket' }, list: [{ id: 'a1', name: 'apnaMarket', key: 'apnamarket' }] };
    await renderAt('/', <ApplicationSwitcher />);
    expect(document.body.textContent).toContain('apnaMarket');
    expect(document.body.textContent).not.toMatch(/e-commerce/i);
    // The switcher shows only the real name (the old card's sub-label is gone).
    expect(document.querySelector('[aria-label="Application: apnaMarket. Switch application"]')).toBeTruthy();
  });

  it('T-REAL-15 the DSAR desk with no requests: an empty state, no sample names', async () => {
    dsarPage = { window: 'Data Principal requests · Rule 13 window: 90 days', workflow_hint: 'Every request runs the assisted workflow.', steps: ['Received'], requests: [], counts: { open: 0, overdue: 0, responded: 0, all: 0 } };
    await renderAt('/dsar', <DsarPage />);
    expect(document.body.textContent).toContain('No requests yet');
    expect(document.body.textContent).not.toContain('कमला');
  });

  it('T-REAL-16 the DSAR desk lists real requests', async () => {
    dsarPage = {
      window: 'w', workflow_hint: 'h', steps: ['Received', 'Verify identity'],
      requests: [{ id: 'DSAR-2026-001', name: 'Asha Verma', type: 'Erasure', app: 'Shop', channel: 'via Email', received: '2026-11-01', status: 'in_progress', due: 'due in 80d', tags: [], bucket: 'open', step: 1, located: [], draft: null }],
      counts: { open: 1, overdue: 0, responded: 0, all: 1 }
    };
    // The rebuilt queue is a table (one row per request, dates with tooltips).
    await renderAt('/dsar', <TooltipProvider><DsarPage /></TooltipProvider>);
    const queueRow = document.querySelector('tr[data-row-id="DSAR-2026-001"]');
    expect(queueRow.textContent).toContain('Asha Verma');
    expect(queueRow.textContent).toContain('Erasure');
    expect(document.body.textContent).not.toContain('No requests yet');
  });
});

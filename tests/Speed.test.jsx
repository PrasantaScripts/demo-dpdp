// Faster pages (2026-11-13):
//   - each page's /ui data is remembered: going back to a page shows it at
//     once, while a fresh copy loads behind it (and replaces it);
//   - adding or archiving an application in Settings updates the app-wide
//     list, so the pages that use it see the change without a reload.
//
// T-PERF-01, T-PERF-05 (T-PERF-02 .. 04 are in the page tests).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let answers = [];
vi.mock('../src/api/ui.api.js', () => ({
  getPage: vi.fn(() => new Promise((resolve) => { answers.push(resolve); }))
}));
let applications = [];
vi.mock('../src/api/applications.api.js', () => ({
  listApplications: vi.fn(async () => ({ data: structuredClone(applications) })),
  createApplication: vi.fn(async (body) => { applications.push({ id: `app-${applications.length + 1}`, status: 'active', ...body }); return applications.at(-1); }),
  archiveApplication: vi.fn()
}));

const uiApi = await import('../src/api/ui.api.js');
const { store, setSession, clearSession, setAppList, setCurrentApp } = await import('../src/app/store.js');
const { useUiData } = await import('../src/hooks/useUiData.js');
const { ApplicationsTab } = await import('../src/features/settings/ApplicationsTab.jsx');

let container;
let root;
async function settle() {
  for (let i = 0; i < 4; i += 1) await act(async () => { await Promise.resolve(); });
}
async function render(element) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => { root.render(<Provider store={store}>{element}</Provider>); });
  await settle();
}
async function unmount() {
  await act(async () => { root.unmount(); });
  document.body.innerHTML = '';
}

function Page() {
  const { data, loading } = useUiData('consent');
  return <div>{loading && !data ? 'Loading…' : `data: ${data?.label}`}</div>;
}

beforeEach(() => {
  answers = [];
  applications = [];
  vi.clearAllMocks();
  store.dispatch(clearSession());
  store.dispatch(setSession({ access_token: 'a', refresh_token: 'r', user: { id: 'u1', roles: [{ role: 'OrgAdmin' }] } }));
});
afterEach(async () => { if (root) await act(async () => { root.unmount(); }); document.body.innerHTML = ''; });

// Performance review (2026-12-08): the Consent manager asked for /ui/consent
// twice on a cold load, and a late answer could replace a newer one.
describe('One request per page', () => {
  function signInAs(userId) {
    store.dispatch(clearSession());
    store.dispatch(setSession({ access_token: 'a', refresh_token: 'r', user: { id: userId, roles: [{ role: 'OrgAdmin' }] } }));
  }

  it('T-PERF-06 two copies of a page mounting while its request is out ask the server once, and both show the answer', async () => {
    signInAs('u-perf-06');
    await render(<><Page /><Page /></>);
    expect(uiApi.getPage).toHaveBeenCalledTimes(1);
    await act(async () => { answers[0]({ label: 'shared' }); });
    await settle();
    expect(document.body.textContent).toBe('data: shareddata: shared');
  });

  it('T-PERF-07 the page unmounting and mounting again before its answer arrives does not ask again', async () => {
    signInAs('u-perf-07');
    await render(<Page />);
    await unmount();
    await render(<Page />);
    expect(uiApi.getPage).toHaveBeenCalledTimes(1);
    await act(async () => { answers[0]({ label: 'once' }); });
    await settle();
    expect(document.body.textContent).toBe('data: once');
  });

  it('T-PERF-08 a late answer for the application left behind never replaces the one now chosen', async () => {
    signInAs('u-perf-08');
    store.dispatch(setCurrentApp('app-left'));
    await render(<Page />);
    store.dispatch(setCurrentApp('app-chosen'));
    await settle();
    expect(uiApi.getPage).toHaveBeenCalledTimes(2);

    // The chosen application's answer arrives first, the old one after it.
    await act(async () => { answers[1]({ label: 'chosen' }); });
    await settle();
    await act(async () => { answers[0]({ label: 'left behind' }); });
    await settle();
    expect(document.body.textContent).toBe('data: chosen');
    store.dispatch(setCurrentApp(null));
  });
});

describe('Faster pages', () => {
  it('T-PERF-01 a page seen before shows at once, then takes the fresh copy', async () => {
    await render(<Page />);
    expect(document.body.textContent).toBe('Loading…');
    await act(async () => { answers[0]({ label: 'first' }); });
    await settle();
    expect(document.body.textContent).toBe('data: first');
    await unmount();

    // Back to the page: what it had, immediately — and a fresh copy is asked for.
    await render(<Page />);
    expect(document.body.textContent).toBe('data: first');
    expect(uiApi.getPage).toHaveBeenCalledTimes(2);
    await act(async () => { answers[1]({ label: 'second' }); });
    await settle();
    expect(document.body.textContent).toBe('data: second');
    await unmount();

    // Another person signing in on this browser never sees it.
    store.dispatch(clearSession());
    store.dispatch(setSession({ access_token: 'b', refresh_token: 'r', user: { id: 'u2', roles: [{ role: 'OrgAdmin' }] } }));
    await render(<Page />);
    expect(document.body.textContent).toBe('Loading…');
  });

  it('T-PERF-05 whenever Settings → Applications loads its list (on opening, after create or archive), the app-wide list follows', async () => {
    store.dispatch(setAppList([]));
    applications = [{ id: 'app-1', name: 'Live Shop', key: 'liveshop', status: 'active', branding: {} }];
    // The applications table (DataTable kit) keeps its search and sort in the URL, so it needs a router.
    await render(<MemoryRouter><ApplicationsTab /></MemoryRouter>);
    expect(store.getState().session.appList.map((a) => a.id)).toEqual(['app-1']);
  });
});

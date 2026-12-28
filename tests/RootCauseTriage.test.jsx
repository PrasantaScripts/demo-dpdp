// Root cause triage (owner decision Q7, 2026-11-28): a Triage column and
// filter, a triage control in the incident detail (PUT /incidents/:ref/triage)
// and bulk triage of the ticked incidents (POST /incidents/bulk/triage), for
// OrgAdmin, AppAdmin and DPO only. The e2e side is e2e/tests/bulk-actions.spec.js.
//
// TC-TRIAGE-01, TC-TRIAGE-02, TC-BULK-03, TC-BULK-06.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { toastMock } = vi.hoisted(() => ({ toastMock: Object.assign(vi.fn(), { error: vi.fn() }) }));
vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));
vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));

let page;
vi.mock('../src/api/ui.api.js', () => ({ getPage: vi.fn(async () => page), getShell: vi.fn(async () => null) }));
vi.mock('../src/api/incidents.api.js', () => ({
  setIncidentTriage: vi.fn(),
  bulkSetIncidentTriage: vi.fn(),
  // The detail's attachments section (RootCauseAttachments.test.jsx covers it).
  listIncidentAttachments: vi.fn(async () => []),
  addIncidentAttachment: vi.fn(),
  removeIncidentAttachment: vi.fn(),
  downloadIncidentAttachment: vi.fn()
}));

const uiApi = await import('../src/api/ui.api.js');
const incidentsApi = await import('../src/api/incidents.api.js');
const { RcaPage } = await import('../src/features/rca/RcaPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

function incident(fields) {
  return {
    title: 'Finding', severity: 'high', kind: 'Violation', app: 'apnaMarket', status_line: 'Remediation in progress',
    detected: 'detected 2026-07-21 · reported by Graph validation', clauses: ['S.6(1)'], pii: [], trace: [], lineages: [],
    triage: { status: 'open' }, ...fields
  };
}

function basePage() {
  return {
    crumb: 'Breach & violation analysis',
    incidents: [
      incident({ id: 'INC-2026-001', ref: 'INC-aaa', title: 'Pre-consent CRM enrolment', triage: { status: 'acknowledged', note: 'Product Eng owns it', updated_at: '2026-07-22T09:30:00.000Z', updated_by_name: 'Priya Sharma' } }),
      incident({ id: 'INC-2026-002', ref: 'INC-bbb', title: 'Unencrypted export', clauses: ['S.8(5)'] }),
      incident({ id: 'INC-2026-003', ref: 'INC-ccc', title: 'Promo CSV exposed', severity: 'medium', clauses: ['S.8(5)'], triage: { status: 'dismissed' } })
    ]
  };
}

let userCount = 0;
function renderRca({ role = 'DPO', currentAppId = 'app-1', route = '/rca' } = {}) {
  userCount += 1;
  const user = { id: `rca-user-${userCount}`, roles: [{ role }], permissions: [] };
  const store = configureStore({
    reducer: { auth: () => ({ user }), session: () => ({ currentAppId, appList: [{ id: 'app-1', name: 'apnaMarket' }] }) }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TooltipProvider><RcaPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

function table() {
  return document.querySelector('[data-table-id="rca.incidents"]');
}

function rowOf(id) {
  return table().querySelector(`tr[data-row-id="${id}"]`);
}

function triageSection() {
  return document.querySelector('[data-incident-triage]');
}

async function bulkButton(user, label, ids) {
  for (const id of ids) await user.click(within(rowOf(id)).getByRole('checkbox'));
  return within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: label });
}

const originalMatchMedia = window.matchMedia;
beforeEach(() => {
  page = basePage();
  vi.clearAllMocks();
  window.localStorage.clear();
  window.matchMedia = (query) => ({
    matches: query === '(min-width: 1280px)', media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; }
  });
});
afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('Root cause triage', () => {
  it('TC-TRIAGE-01 each incident shows its triage in the Triage column, and Triage is a filter', async () => {
    renderRca({ route: '/rca?f.triage=in:dismissed' });
    await waitFor(() => expect(rowOf('INC-2026-003')).not.toBeNull());
    expect(within(rowOf('INC-2026-003')).getByText('Dismissed')).toBeTruthy();
    // Only the dismissed incident passes the filter, and the chip says so.
    expect(rowOf('INC-2026-001')).toBeNull();
    expect(table().querySelector('[data-filter-chip="triage"]').textContent).toContain('Triage');
    cleanup();

    renderRca();
    await waitFor(() => expect(rowOf('INC-2026-001')).not.toBeNull());
    expect(within(rowOf('INC-2026-001')).getByText('Acknowledged')).toBeTruthy();
    expect(within(rowOf('INC-2026-002')).getByText('Open')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: /Triage/ })).toBeTruthy();
  });

  it('TC-TRIAGE-02 the detail shows the triage and saves a change with PUT /incidents/:ref/triage, then reads the page again', async () => {
    const user = userEvent.setup();
    incidentsApi.setIncidentTriage.mockResolvedValue({ ref: 'INC-aaa', status: 'resolved' });
    renderRca();
    await waitFor(() => expect(triageSection()).not.toBeNull());
    expect(triageSection().textContent).toContain('Priya Sharma');
    expect(triageSection().textContent).toContain('Product Eng owns it');
    const save = within(triageSection()).getByRole('button', { name: 'Save triage' });
    expect(save.disabled).toBe(true);

    await user.click(within(triageSection()).getByRole('radio', { name: 'Resolved' }));
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(triageSection()).getByRole('button', { name: 'Save triage' }));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('INC-2026-001: resolved'));
    expect(incidentsApi.setIncidentTriage).toHaveBeenCalledWith('INC-aaa', { application_id: 'app-1', status: 'resolved', note: 'Product Eng owns it' });
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
  });

  it('TC-BULK-03 bulk triage sends one request for the application, with the refs; with no application picked it is off', async () => {
    const user = userEvent.setup();
    incidentsApi.bulkSetIncidentTriage.mockResolvedValue({
      results: [{ id: 'INC-bbb', ok: true, record: {} }, { id: 'INC-ccc', ok: false, error: { code: 'NOT_FOUND', message: 'Incident not found' } }],
      succeeded: 1,
      failed: 1
    });
    renderRca();
    await waitFor(() => expect(rowOf('INC-2026-002')).not.toBeNull());
    const bar = () => screen.getByRole('region', { name: 'Bulk actions' });
    await bulkButton(user, 'Acknowledge', ['INC-2026-002', 'INC-2026-003']);
    expect(within(bar()).getAllByRole('button').map((button) => button.textContent.trim()))
      .toEqual(['Acknowledge', 'Resolve', 'Dismiss', 'Reopen', 'Clear selection']);
    await user.click(within(bar()).getByRole('button', { name: 'Acknowledge' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Acknowledge 2 incidents?' });
    await user.click(within(dialog).getByRole('button', { name: 'Acknowledge 2 incidents' }));

    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(incidentsApi.bulkSetIncidentTriage).toHaveBeenCalledWith({ application_id: 'app-1', refs: ['INC-bbb', 'INC-ccc'], status: 'acknowledged' });
    const [line, options] = toastMock.mock.calls[0];
    expect(line).toBe('1 updated · 1 not changed');
    render(options.description);
    expect(document.querySelector('[data-bulk-failures]').textContent).toBe("INC-2026-003: not in this application's current analysis run");
    cleanup();

    // No single application: the rows do not say theirs, so triage cannot be saved.
    renderRca({ currentAppId: null });
    await waitFor(() => expect(rowOf('INC-2026-002')).not.toBeNull());
    expect((await bulkButton(user, 'Resolve', ['INC-2026-002'])).disabled).toBe(true);
    expect(within(triageSection()).getByRole('button', { name: 'Save triage' }).disabled).toBe(true);
    cleanup();

    // Unless every ticked incident carries its application: then one request per application.
    page = { ...page, incidents: page.incidents.map((item, index) => ({ ...item, application_id: index === 0 ? 'app-1' : 'app-2' })) };
    incidentsApi.bulkSetIncidentTriage.mockClear();
    incidentsApi.bulkSetIncidentTriage.mockImplementation(async (body) => ({ results: body.refs.map((ref) => ({ id: ref, ok: true })), succeeded: body.refs.length, failed: 0 }));
    renderRca({ currentAppId: null });
    await waitFor(() => expect(rowOf('INC-2026-002')).not.toBeNull());
    const reopen = await bulkButton(user, 'Reopen', ['INC-2026-001', 'INC-2026-002']);
    expect(reopen.disabled).toBe(false);
    await user.click(reopen);
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Reopen 2 incidents' }));
    await waitFor(() => expect(incidentsApi.bulkSetIncidentTriage).toHaveBeenCalledTimes(2));
    expect(incidentsApi.bulkSetIncidentTriage.mock.calls.map(([body]) => body)).toEqual([
      { application_id: 'app-1', refs: ['INC-aaa'], status: 'open' },
      { application_id: 'app-2', refs: ['INC-bbb'], status: 'open' }
    ]);
  });

  it('TC-BULK-06 a Support Agent sees the triage but can tick nothing and change nothing', async () => {
    renderRca({ role: 'SupportAgent' });
    await waitFor(() => expect(triageSection()).not.toBeNull());
    expect(table().querySelector('[role="checkbox"]')).toBeNull();
    expect(within(triageSection()).queryByRole('button', { name: 'Save triage' })).toBeNull();
    expect(triageSection().textContent).toContain('Acknowledged');
  });
});

// Violations export (2026-12-02): the Root cause page's Export button and
// dialog (GET /incidents/export). The e2e side is e2e/tests/violations-export.spec.js.
//
// TC-EXPORT-01 … TC-EXPORT-04.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { toastMock } = vi.hoisted(() => ({ toastMock: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));
vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));
vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));

let page;
vi.mock('../src/api/ui.api.js', () => ({ getPage: vi.fn(async () => page), getShell: vi.fn(async () => null) }));
vi.mock('../src/api/incidents.api.js', () => ({
  setIncidentTriage: vi.fn(), bulkSetIncidentTriage: vi.fn(), exportViolations: vi.fn()
}));

const incidentsApi = await import('../src/api/incidents.api.js');
const { RcaPage } = await import('../src/features/rca/RcaPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');
const { exportOptions, exportParams, allChosen } = await import('../src/features/rca/violationsExport.js');

vi.setConfig({ testTimeout: 30000 });

function incident(fields) {
  return {
    title: 'Finding', severity: 'high', kind: 'Violation', app: 'apnaMarket', status_line: '',
    detected: 'detected 2026-07-21', clauses: ['S.6(1)'], pii: [], trace: [], lineages: [],
    triage: { status: 'open' }, ...fields
  };
}

function basePage() {
  return {
    crumb: 'Breach & violation analysis',
    incidents: [
      incident({ id: 'INC-1', ref: 'INC-a', severity: 'high', kind: 'Violation', triage: { status: 'acknowledged' } }),
      incident({ id: 'INC-2', ref: 'INC-b', severity: 'medium', kind: 'Rights gap' }),
      incident({ id: 'INC-3', ref: 'INC-c', severity: 'high', kind: 'Rights gap' }),
      incident({ id: 'INC-4', ref: 'INC-d', severity: 'low', kind: 'Violation', triage: { status: 'dismissed' } })
    ]
  };
}

function renderRca({ currentAppId = 'app-1' } = {}) {
  const user = { id: 'export-user', roles: [{ role: 'SupportAgent' }], permissions: [] };
  const store = configureStore({
    reducer: { auth: () => ({ user }), session: () => ({ currentAppId, appList: [{ id: 'app-1', name: 'apnaMarket' }] }) }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/rca']}>
        <TooltipProvider><RcaPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

async function openExport(user) {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Export' })).toBeTruthy());
  await user.click(screen.getByRole('button', { name: 'Export' }));
  return screen.getByRole('dialog', { name: 'Export violations' });
}

function countText(dialog) {
  return dialog.querySelector('[data-export-count]').textContent;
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
  URL.createObjectURL = vi.fn(() => 'blob:export');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('Violations export', () => {
  it('TC-EXPORT-01 the options carry live counts from the page rows, and the params name only narrowed groups', () => {
    const rows = [
      { issue: 'Violation', severity: 'high', triageStatus: 'open' },
      { issue: 'Rights gap', severity: 'medium', triageStatus: 'open' },
      { issue: 'Rights gap', severity: 'critical', triageStatus: 'resolved' }
    ];
    const options = exportOptions(rows);
    expect(options.kind).toEqual([{ value: 'Rights gap', label: 'Rights gap', count: 2 }, { value: 'Violation', label: 'Violation', count: 1 }]);
    expect(options.severity.map((option) => option.value)).toEqual(['critical', 'high', 'medium']);
    expect(options.triage.map((option) => [option.value, option.count])).toEqual([
      ['open', 2], ['acknowledged', 0], ['resolved', 1], ['dismissed', 0]
    ]);

    const base = { applicationId: 'app-1', format: 'pdf', options };
    expect(exportParams({ ...base, scope: 'all', chosen: allChosen(options) })).toEqual({ application_id: 'app-1', format: 'pdf' });
    expect(exportParams({ ...base, scope: 'choose', chosen: allChosen(options) })).toEqual({ application_id: 'app-1', format: 'pdf' });
    const chosen = { ...allChosen(options), kind: ['Rights gap'], triage: ['open', 'acknowledged'] };
    expect(exportParams({ ...base, scope: 'choose', chosen })).toEqual({
      application_id: 'app-1', format: 'pdf', kind: 'Rights gap', triage: 'open,acknowledged'
    });
  });

  it('TC-EXPORT-02 Export as PDF with only "Rights gap" sends those params, saves the file and closes', async () => {
    const user = userEvent.setup();
    incidentsApi.exportViolations.mockResolvedValue({
      data: new Blob(['%PDF-1.3']), headers: { 'content-disposition': 'attachment; filename="violations-apnamarket-2026-12-02.pdf"' }
    });
    renderRca();
    const dialog = await openExport(user);
    expect(countText(dialog)).toBe('4 incidents will be exported.');

    await user.click(within(dialog).getByRole('radio', { name: 'PDF' }));
    await user.click(within(dialog).getByRole('radio', { name: 'Choose' }));
    expect(within(dialog).getByRole('checkbox', { name: /Rights gap \(2\)/ })).toBeTruthy();
    expect(within(dialog).getByRole('checkbox', { name: /High \(2\)/ })).toBeTruthy();
    expect(within(dialog).getByRole('checkbox', { name: /Dismissed \(1\)/ })).toBeTruthy();
    await user.click(within(dialog).getByRole('checkbox', { name: /Violation \(2\)/ }));
    expect(countText(dialog)).toBe('2 incidents will be exported.');

    const saved = [];
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function recordClick() { saved.push(this.download); });
    await user.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(incidentsApi.exportViolations).toHaveBeenCalledTimes(1));
    expect(incidentsApi.exportViolations).toHaveBeenCalledWith({ application_id: 'app-1', format: 'pdf', kind: 'Rights gap' });
    await waitFor(() => expect(saved).toEqual(['violations-apnamarket-2026-12-02.pdf']));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    clickSpy.mockRestore();
  });

  it('TC-EXPORT-03 unticking every option of a group leaves nothing to export, and Export is off', async () => {
    const user = userEvent.setup();
    renderRca();
    const dialog = await openExport(user);
    await user.click(within(dialog).getByRole('radio', { name: 'Choose' }));
    for (const name of [/High \(2\)/, /Medium \(1\)/, /Low \(1\)/]) {
      await user.click(within(dialog).getByRole('checkbox', { name }));
    }
    expect(countText(dialog)).toBe('No incident matches these choices.');
    expect(within(dialog).getByRole('button', { name: 'Export' }).disabled).toBe(true);
  });

  it('TC-EXPORT-04 a failed export shows the server message; without an application Export is off', async () => {
    const user = userEvent.setup();
    const body = new Blob([JSON.stringify({ error: { code: 'NO_ANALYSIS_RUN', message: 'This application has no analysis run yet.' } })]);
    incidentsApi.exportViolations.mockRejectedValue({ response: { status: 404, data: body } });
    renderRca();
    const dialog = await openExport(user);
    await user.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('This application has no analysis run yet.'));
    expect(screen.getByRole('dialog', { name: 'Export violations' })).toBeTruthy();
    cleanup();

    renderRca({ currentAppId: null });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Export' })).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Export' }).disabled).toBe(true);
  });
});

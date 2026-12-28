// TC-BULK-02: the one bulk-action flow of the DataTable kit (useBulkAction):
// a confirm dialog with the count and the effect (and a required field when
// the endpoint needs one), a busy state, a summary toast listing each row that
// did not change, then the refetch and a cleared selection.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { DataTable, useBulkAction } from '../../../src/components/data-table/index.js';
import { TooltipProvider } from '../../../src/components/primitives/tooltip.jsx';
import { columns, incidents, makeStore } from './renderTable.jsx';

const { toastMock } = vi.hoisted(() => ({ toastMock: Object.assign(vi.fn(), { error: vi.fn() }) }));
vi.mock('../../../src/components/primitives/popover.jsx', () => import('../../support/simplePopover.jsx'));
vi.mock('../../../src/components/primitives/dropdown-menu.jsx', () => import('../../support/simpleDropdownMenu.jsx'));
vi.mock('../../../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));

// The first render of the whole kit can be slow on a loaded machine.
vi.setConfig({ testTimeout: 30000 });

function Screen({ config }) {
  const bulk = useBulkAction();
  return (
    <>
      <DataTable id="test.bulk" columns={columns} data={incidents} bulkActions={[bulk.actionFor(config)]} />
      {bulk.dialog}
    </>
  );
}

function renderScreen(config) {
  return render(
    <Provider store={makeStore()}>
      <MemoryRouter initialEntries={['/incidents']}>
        <TooltipProvider><div style={{ height: 600 }}><Screen config={config} /></div></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

function baseConfig(overrides = {}) {
  return {
    label: 'Resolve',
    title: (count) => `Resolve ${count} incidents?`,
    description: () => 'Each incident is marked resolved.',
    confirmLabel: (count) => `Resolve ${count} incidents`,
    run: vi.fn(async (records) => ({
      results: records.map((record) => (record.id === 'INC-4'
        ? { id: record.id, ok: false, error: { code: 'NOT_FOUND', message: 'Incident not found' } }
        : { id: record.id, ok: true, record: {} })),
      succeeded: records.filter((record) => record.id !== 'INC-4').length,
      failed: records.filter((record) => record.id === 'INC-4').length
    })),
    idOf: (record) => record.id,
    labelOf: (record) => record.id,
    failedAction: 'resolve the incidents',
    onDone: vi.fn(async () => {}),
    ...overrides
  };
}

async function tick(user, ...ids) {
  for (const id of ids) await user.click(screen.getByRole('checkbox', { name: `Select row ${id}` }));
}

beforeEach(() => {
  window.localStorage.clear();
  toastMock.mockClear();
  toastMock.error.mockClear();
});
afterEach(cleanup);

describe('useBulkAction', () => {
  it('TC-BULK-02 confirm states the count and effect; the result toast lists what did not change; then refetch and clear', async () => {
    const user = userEvent.setup();
    const config = baseConfig();
    renderScreen(config);
    await tick(user, 'INC-1', 'INC-4');
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Resolve' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Resolve 2 incidents?' });
    expect(dialog.textContent).toContain('Each incident is marked resolved.');
    // Cancel sends nothing.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(config.run).not.toHaveBeenCalled();

    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Resolve' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Resolve 2 incidents' }));

    await waitFor(() => expect(config.onDone).toHaveBeenCalled());
    expect(config.run.mock.calls[0][0].map((record) => record.id)).toEqual(['INC-1', 'INC-4']);
    const [line, options] = toastMock.mock.calls[0];
    expect(line).toBe('1 updated · 1 not changed');
    render(options.description);
    expect(screen.getByText('INC-4', { selector: '[data-bulk-failures] span' })).toBeTruthy();
    expect(document.querySelector('[data-bulk-failures]').textContent).toBe('INC-4: Incident not found');
    // The selection is cleared, so the bar is gone.
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('TC-BULK-02 a required comment must be filled in; a refused request changes nothing and says why', async () => {
    const user = userEvent.setup();
    const config = baseConfig({
      field: { label: 'Comment', required: true },
      run: vi.fn(async () => { throw { response: { data: { error: { code: 'FORBIDDEN', message: 'Insufficient role' } } } }; })
    });
    renderScreen(config);
    await tick(user, 'INC-2');
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Resolve' }));
    const dialog = await screen.findByRole('alertdialog');
    const confirm = within(dialog).getByRole('button', { name: 'Resolve 1 incidents' });
    expect(confirm.disabled).toBe(true);
    await user.type(within(dialog).getByLabelText('Comment *'), 'Purged by the nightly job');
    expect(confirm.disabled).toBe(false);
    await user.click(confirm);

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('Insufficient role'));
    expect(config.run.mock.calls[0][1]).toBe('Purged by the nightly job');
    expect(config.onDone).not.toHaveBeenCalled();
    // Still selected and still asking: nothing changed.
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('TC-BULK-02 an action that cannot run on the ticked rows is off and says why', async () => {
    const user = userEvent.setup();
    renderScreen(baseConfig({
      disabled: (records) => records.some((record) => record.status === 'resolved'),
      disabledReason: 'Some ticked incidents are already resolved.'
    }));
    await tick(user, 'INC-1');
    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    expect(within(bar).getByRole('button', { name: 'Resolve' }).disabled).toBe(false);
    await tick(user, 'INC-3');
    expect(within(bar).getByRole('button', { name: 'Resolve' }).disabled).toBe(true);
  });
});

// Settings → Retention: bulk Resolve with one required comment (owner
// decision Q7, 2026-11-28: POST /retention-violations/bulk/resolve), for the
// roles that may resolve (OrgAdmin, AppAdmin, DPO).
//
// TC-BULK-05, TC-BULK-06.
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
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));

const VIOLATIONS = [
  { _id: 'v1', source_collection: 'dsar_requests', code: 'DSAR-0042', source_id: 's1', retention_until: '2026-10-01T00:00:00.000Z', detected_at: '2026-11-26T01:00:00.000Z', status: 'open' },
  { _id: 'v2', source_collection: 'api_keys', code: null, source_id: 'key-000000000003', retention_until: '2026-09-01T00:00:00.000Z', detected_at: '2026-11-20T01:00:00.000Z', status: 'open' },
  { _id: 'v3', source_collection: 'vendor_documents', code: 'VDOC-0007', source_id: 's3', retention_until: '2026-08-01T00:00:00.000Z', detected_at: '2026-11-01T01:00:00.000Z', status: 'resolved' }
];
vi.mock('../src/api/settings.api.js', () => ({
  listRetentionViolations: vi.fn(async () => VIOLATIONS),
  resolveViolation: vi.fn(),
  bulkResolveRetention: vi.fn()
}));

const settingsApi = await import('../src/api/settings.api.js');
const { RetentionTab } = await import('../src/features/settings/RetentionTab.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

let userCount = 0;
function renderTab(role = 'DPO') {
  userCount += 1;
  const store = configureStore({ reducer: { auth: () => ({ user: { id: `retention-${userCount}`, roles: [{ role }] } }) } });
  // Every status, so the resolved row is listed too.
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/settings/retention?f.status=']}>
        <TooltipProvider><RetentionTab /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});
afterEach(cleanup);

describe('Settings → Retention bulk resolve', () => {
  it('TC-BULK-05 Resolve takes one required comment for every ticked open violation, then reads the list again', async () => {
    const user = userEvent.setup();
    settingsApi.bulkResolveRetention.mockResolvedValue({
      results: [{ id: 'v1', ok: true, record: {} }, { id: 'v2', ok: false, error: { code: 'NOT_FOUND', message: 'Not found' } }],
      succeeded: 1,
      failed: 1
    });
    renderTab();
    await user.click(await screen.findByRole('checkbox', { name: 'Select row v1' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row v2' }));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Resolve' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Resolve 2 violations?' });
    const confirm = within(dialog).getByRole('button', { name: 'Resolve 2 violations' });
    expect(confirm.disabled).toBe(true);
    await user.type(within(dialog).getByLabelText('Comment *'), 'Purged by the nightly job');
    const loadsBefore = settingsApi.listRetentionViolations.mock.calls.length;
    await user.click(confirm);

    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(settingsApi.bulkResolveRetention).toHaveBeenCalledWith({ ids: ['v1', 'v2'], comment: 'Purged by the nightly job' });
    const [line, options] = toastMock.mock.calls[0];
    expect(line).toBe('1 updated · 1 not changed');
    // A violation with no code is named by its record id.
    expect(render(options.description).container.textContent).toBe('key-000000000003: Not found');
    await waitFor(() => expect(settingsApi.listRetentionViolations.mock.calls.length).toBe(loadsBefore + 1));
  });

  it('TC-BULK-05 a resolved violation in the selection turns Resolve off, so a resolution is never overwritten', async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(await screen.findByRole('checkbox', { name: 'Select row v1' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row v3' }));
    expect(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Resolve' }).disabled).toBe(true);
  });

  it('TC-BULK-06 a Support Agent cannot tick violations', async () => {
    renderTab('SupportAgent');
    await screen.findByText('DSAR-0042');
    expect(screen.queryByRole('checkbox', { name: 'Select row v1' })).toBeNull();
  });
});

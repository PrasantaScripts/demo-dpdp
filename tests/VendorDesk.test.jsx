// Vendor desk writes (owner decision Q8, 2026-11-28): "Add vendor" is
// POST /vendors, "Mark contract active" is POST /vendors/:record_id/activate,
// and vendors added by hand are marked in the register. The e2e side is
// e2e/tests/vendor-workflow.spec.js.
//
// TC-VND-01 .. TC-VND-05.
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
vi.mock('../src/api/vendors.api.js', () => ({ createVendor: vi.fn(), activateVendor: vi.fn() }));

const uiApi = await import('../src/api/ui.api.js');
const vendorsApi = await import('../src/api/vendors.api.js');
const { VendorsPage } = await import('../src/features/vendors/VendorsPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');
const { vendorsNote } = await import('../src/features/monitor/displayText.js');

vi.setConfig({ testTimeout: 30000 });

const CHECKLIST_DONE = [
  { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
  { ok: true, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' }
];
const CHECKLIST_OPEN = CHECKLIST_DONE.map((item) => ({ ...item, ok: false }));

function vendor(fields) {
  return {
    category: 'CRM', app: 'apnaMarket', country: 'India', cross_border: false, dates: 'no contract dates', owner: 'Ops',
    headline: '', warning: null, pii: ['EmailAddress'], via: 'Via: Signup · resolved from ExtDataProcessor edges in the lineage graph.',
    analysis_ref: 'extdataprocessor-x', ...fields
  };
}

function basePage() {
  return {
    crumb: 'Third-party recipients & processing contracts · S.8(2)',
    intro: 'Every third party.',
    has_analysis_run: true,
    counts: { attention: 2, missing: 1, in_progress: 1, expiring: 0, active: 1, all: 3 },
    vendors: [
      vendor({ id: 'VND-001', record_id: null, source: 'analysis', name: 'Segment', status: 'missing', bucket: ['attention', 'missing'], checklist: CHECKLIST_OPEN }),
      vendor({ id: 'VND-003', record_id: 'v3', source: 'analysis', name: 'Facebook Pixel', status: 'in progress', bucket: ['attention', 'in_progress'], checklist: CHECKLIST_OPEN }),
      vendor({ id: 'VND-006', record_id: 'v6', source: 'manual', analysis_ref: null, name: 'AWS SES', status: 'active', bucket: ['active'], checklist: CHECKLIST_DONE })
    ]
  };
}

let userCount = 0;
function renderDesk({ permissions = ['vendors_manage'], route = '/vendors' } = {}) {
  userCount += 1;
  const user = { id: `vendor-user-${userCount}`, roles: [{ role: 'AppAdmin' }], permissions };
  const store = configureStore({
    reducer: {
      auth: () => ({ user }),
      session: () => ({ currentAppId: 'app-1', appList: [{ id: 'app-1', name: 'apnaMarket' }] })
    }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TooltipProvider><VendorsPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

// The wide split takes every pointerdown in jsdom (see DsarDesk.test.jsx): focus, then type.
async function typeInto(user, field, text) {
  field.focus();
  await user.keyboard(text);
}

function detailPanel() {
  return document.querySelector('[data-slot="detail-panel"]');
}

async function selectVendor(user, name) {
  await user.click(await screen.findByRole('row', { name: new RegExp(`^${name}`) }));
  await waitFor(() => expect(within(detailPanel()).getByRole('heading', { level: 2 }).textContent).toBe(name));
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

describe('Vendor desk — writes', () => {
  it('TC-VND-01 "Add vendor" sends POST /vendors with the filled-in fields, refetches and selects the new vendor', async () => {
    const user = userEvent.setup();
    vendorsApi.createVendor.mockImplementation(async (body) => {
      page = {
        ...page,
        vendors: [...page.vendors, vendor({ id: 'VND-007', record_id: 'v7', source: 'manual', analysis_ref: null, name: body.name, status: 'missing', bucket: ['attention', 'missing'], checklist: CHECKLIST_OPEN })]
      };
      return { id: 'v7', code: 'VND-007', name: body.name };
    });
    renderDesk();
    await user.click(await screen.findByRole('button', { name: 'Add vendor' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add vendor' });
    await user.click(within(sheet).getByRole('button', { name: 'Add vendor' }));
    expect(within(sheet).getByText('Enter the vendor\'s name.')).toBeTruthy();
    expect(vendorsApi.createVendor).not.toHaveBeenCalled();

    await typeInto(user, within(sheet).getByLabelText('Name *'), 'Freshdesk');
    await typeInto(user, within(sheet).getByLabelText('Jurisdiction'), 'US');
    await user.click(within(sheet).getByRole('checkbox'));
    await user.click(within(sheet).getByRole('button', { name: 'Email address' }));
    await typeInto(user, within(sheet).getByLabelText('Activities (comma-separated RoPA names)'), 'Support, , Billing');
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(sheet).getByRole('button', { name: 'Add vendor' }));

    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('VND-007 added'));
    expect(vendorsApi.createVendor).toHaveBeenCalledWith({
      application_id: 'app-1', name: 'Freshdesk', jurisdiction: 'US', cross_border: true,
      pii_shared: ['EmailAddress'], activities: ['Support', 'Billing']
    });
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
    await waitFor(() => expect(within(detailPanel()).getByRole('heading', { level: 2 }).textContent).toBe('Freshdesk'));
  });

  it('TC-VND-02 "Mark contract active" posts the row\'s record_id; a refusal names the gaps; a graph-only row cannot', async () => {
    const user = userEvent.setup();
    vendorsApi.activateVendor.mockRejectedValueOnce({
      response: { data: { error: { code: 'STATE_TRANSITION_INVALID', message: 'Activation blocked', details: [{ message: 'DPA not marked complete' }, { message: 'signed_on date required' }] } } }
    });
    renderDesk();
    // Segment comes from the lineage graph with no vendor record: the button is off.
    await selectVendor(user, 'Segment');
    expect(within(detailPanel()).getByRole('button', { name: 'Mark contract active' }).disabled).toBe(true);

    await selectVendor(user, 'Facebook Pixel');
    await user.click(within(detailPanel()).getByRole('button', { name: 'Mark contract active' }));
    let confirm = await screen.findByRole('alertdialog');
    expect(confirm.textContent).toContain('0 of 2 in place');
    await user.click(within(confirm).getByRole('button', { name: 'Mark contract active' }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('Activation blocked', { description: 'DPA not marked complete · signed_on date required' }));
    expect(vendorsApi.activateVendor).toHaveBeenCalledWith('v3');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));

    vendorsApi.activateVendor.mockResolvedValueOnce({ id: 'v3', contract_status: 'active' });
    await user.click(within(detailPanel()).getByRole('button', { name: 'Mark contract active' }));
    confirm = await screen.findByRole('alertdialog');
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(confirm).getByRole('button', { name: 'Mark contract active' }));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('Contract with Facebook Pixel marked active'));
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
  });

  it('TC-VND-03 a vendor added by hand is marked in the register and the detail; a graph processor says it comes from the lineage graph', async () => {
    const user = userEvent.setup();
    renderDesk({ route: '/vendors?view=all' });
    const manualRow = await screen.findByRole('row', { name: /^AWS SES/ });
    expect(within(manualRow).getByText('Added by hand')).toBeTruthy();
    expect(within(screen.getByRole('row', { name: /^Facebook Pixel/ })).queryByText('Added by hand')).toBeNull();

    await selectVendor(user, 'AWS SES');
    expect(within(detailPanel()).getByText('Added by hand (a vendor record the lineage graph does not see)')).toBeTruthy();
    expect(within(detailPanel()).getByText('As recorded with the vendor; the lineage graph does not see this vendor.')).toBeTruthy();

    await selectVendor(user, 'Facebook Pixel');
    expect(within(detailPanel()).getByText('Lineage graph (a processor edge in the latest analysis run)')).toBeTruthy();
    expect(within(detailPanel()).getByText('From the processor edges in the lineage graph.')).toBeTruthy();
  });

  it('TC-VND-04 without "Manage vendors" there is no Add vendor and no Mark contract active; the DPA draft demo stays', async () => {
    const user = userEvent.setup();
    renderDesk({ permissions: ['audit_log'] });
    await selectVendor(user, 'Facebook Pixel');
    expect(screen.queryByRole('button', { name: 'Add vendor' })).toBeNull();
    expect(within(detailPanel()).queryByRole('button', { name: 'Mark contract active' })).toBeNull();
    expect(within(detailPanel()).getByRole('button', { name: 'Generate DPA draft' })).toBeTruthy();
  });

  it('TC-VND-05 Monitor\'s vendor note counts from the status figures and says they include vendors added by hand', () => {
    expect(vendorsNote({ active: 3, in_progress: 1, expiring: 1, missing: 1 }))
      .toBe('6 third parties receive personal data (from the lineage graph and vendors added by hand) · 3 need contract work');
    expect(vendorsNote({ active: 0, in_progress: 0, expiring: 0, missing: 1 }))
      .toBe('1 third party receives personal data (from the lineage graph and vendors added by hand) · 1 needs contract work');
  });
});

// DSAR desk writes (owner decision Q8, 2026-11-28): "Log new request" is a
// real POST /dsars form, and the selected request moves on with
// POST /dsars/:record_id/transition and /respond. Every write refetches
// GET /ui/dsar. The e2e side is e2e/tests/dsar-workflow.spec.js.
//
// TC-DSAR-01 .. TC-DSAR-05.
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
vi.mock('../src/api/dsar.api.js', () => ({
  createDsar: vi.fn(),
  transitionDsar: vi.fn(),
  respondDsar: vi.fn(),
  bulkTransitionDsars: vi.fn()
}));
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => [{ key: 'orders', title: 'Order delivery' }, { key: 'marketing', title: 'Marketing emails' }])
}));

const uiApi = await import('../src/api/ui.api.js');
const dsarApi = await import('../src/api/dsar.api.js');
const consentApi = await import('../src/api/consent.api.js');
const { DsarPage } = await import('../src/features/dsar/DsarPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

const APPS = [{ id: 'app-1', name: 'apnaMarket' }, { id: 'app-2', name: 'Electronics market' }];
const ROLES = {
  orgAdmin: { roles: [{ role: 'OrgAdmin' }], permissions: ['dsar'] },
  supportAgent: { roles: [{ role: 'SupportAgent' }], permissions: ['dsar'] },
  noDsar: { roles: [{ role: 'AppAdmin' }], permissions: ['api_keys'] }
};

function request(fields) {
  return {
    name: 'Rahul Mehta', type: 'Access', app: 'apnaMarket', channel: 'via Web form', received: '2026-07-20',
    due: 'due in 80d', tags: [], lang: 'en', bucket: 'open', step: 0, located: [], draft: 'Dear Rahul, here is your data.',
    ...fields
  };
}

function basePage() {
  return {
    workflow_hint: 'Every request runs the assisted workflow.',
    window: 'Data Principal requests · Rule 13 window: 90 days',
    steps: ['Received', 'Verify identity', 'Locate data', 'Draft response', 'Responded'],
    requests: [
      request({ id: 'DSAR-0001', record_id: 'r1', status: 'new', allowed_transitions: ['in_progress', 'rejected'] }),
      request({ id: 'DSAR-0002', record_id: 'r2', name: 'Anita Rao', status: 'in_progress', allowed_transitions: ['responded', 'rejected'], draft: '' }),
      request({ id: 'DSAR-0003', record_id: 'r3', name: 'Vikram Shah', status: 'responded', bucket: 'responded', allowed_transitions: [] })
    ]
  };
}

// Each test signs in as a new person, so the page cache (useUiData) starts empty.
let userCount = 0;
function renderDesk({ role = 'orgAdmin', route = '/dsar' } = {}) {
  userCount += 1;
  const user = { id: `u-${userCount}`, name: 'Asha Verma', ...ROLES[role] };
  const store = configureStore({
    reducer: {
      auth: () => ({ user }),
      session: () => ({ currentAppId: 'app-1', appList: APPS })
    }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TooltipProvider><DsarPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

// In the wide split, react-resizable-panels takes every pointerdown in jsdom (all
// rects are 0×0, so each press lands on the resize handle) and focus would not move:
// focus the field, then type.
async function typeInto(user, field, text) {
  field.focus();
  await user.keyboard(text);
}

function detailPanel() {
  return document.querySelector('[data-slot="detail-panel"]');
}

async function selectRequest(user, name) {
  // The row's name starts with its checkbox ("Select row DSAR-…") when bulk actions are offered.
  const row = await screen.findByRole('row', { name: new RegExp(name) });
  await user.click(row);
  await waitFor(() => expect(within(detailPanel()).getByRole('heading', { level: 2 }).textContent).toContain(name));
}

const originalMatchMedia = window.matchMedia;
beforeEach(() => {
  page = basePage();
  vi.clearAllMocks();
  window.localStorage.clear();
  // Wide enough for the list and the detail side by side.
  window.matchMedia = (query) => ({
    matches: query === '(min-width: 1280px)', media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; }
  });
});
afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('DSAR desk — log new request', () => {
  it('TC-DSAR-01 the form sends POST /dsars, says "DSAR-0007 logged", refetches the desk and selects the new request', async () => {
    const user = userEvent.setup();
    dsarApi.createDsar.mockImplementation(async (body) => {
      page = { ...page, requests: [request({ id: 'DSAR-0007', record_id: 'r7', name: body.principal_name, status: 'new', allowed_transitions: ['in_progress', 'rejected'] }), ...page.requests] };
      return { id: 'r7', code: 'DSAR-0007', status: 'new' };
    });
    renderDesk();
    await user.click(await screen.findByRole('button', { name: 'Log new request' }));
    const sheet = await screen.findByRole('dialog', { name: 'Log new request' });

    // The application starts on the one the shell is on; its purposes can be ticked.
    expect(within(sheet).getByLabelText('Application *').value).toBe('app-1');
    await waitFor(() => expect(consentApi.listPurposes).toHaveBeenCalledWith({ application_id: 'app-1' }));
    await typeInto(user, within(sheet).getByLabelText('Principal name *'), 'Meera Iyer');
    await typeInto(user, within(sheet).getByLabelText('Principal email'), 'meera@example.in');
    await user.selectOptions(within(sheet).getByLabelText('Type'), 'Erasure');
    await user.selectOptions(within(sheet).getByLabelText('Language'), 'hi');
    await user.selectOptions(within(sheet).getByLabelText('Source'), 'voice');
    await typeInto(user, within(sheet).getByLabelText('Channel label'), 'Phone call');
    await user.click(await within(sheet).findByRole('button', { name: 'Order delivery' }));
    await typeInto(user, within(sheet).getByLabelText('Note'), 'Called the helpline.');
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(sheet).getByRole('button', { name: 'Log request' }));

    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('DSAR-0007 logged'));
    expect(dsarApi.createDsar).toHaveBeenCalledWith({
      application_id: 'app-1', principal_name: 'Meera Iyer', principal_email: 'meera@example.in', type: 'Erasure',
      language: 'hi', source: 'voice', channel_label: 'Phone call', note: 'Called the helpline.', purposes: ['orders']
    });
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
    await waitFor(() => expect(within(detailPanel()).getByRole('heading', { level: 2 }).textContent).toContain('Meera Iyer'));
    expect(screen.queryByRole('dialog', { name: 'Log new request' })).toBeNull();
  });

  it('TC-DSAR-02 the required fields are checked before sending, and a server error shows in the form', async () => {
    const user = userEvent.setup();
    dsarApi.createDsar.mockRejectedValue({ response: { data: { error: { code: 'VALIDATION_ERROR', message: 'application_id invalid' } } } });
    renderDesk();
    await user.click(await screen.findByRole('button', { name: 'Log new request' }));
    const sheet = await screen.findByRole('dialog', { name: 'Log new request' });
    await user.click(within(sheet).getByRole('button', { name: 'Log request' }));
    expect(within(sheet).getByText('Enter the name of the person who made the request.')).toBeTruthy();
    expect(within(sheet).getByLabelText('Principal name *').getAttribute('aria-invalid')).toBe('true');
    expect(dsarApi.createDsar).not.toHaveBeenCalled();

    await typeInto(user, within(sheet).getByLabelText('Principal name *'), '   ');
    await user.click(within(sheet).getByRole('button', { name: 'Log request' }));
    expect(dsarApi.createDsar).not.toHaveBeenCalled();

    await typeInto(user, within(sheet).getByLabelText('Principal name *'), 'Meera');
    await user.click(within(sheet).getByRole('button', { name: 'Log request' }));
    expect((await within(sheet).findByRole('alert')).textContent).toBe('application_id invalid');
    // Optional text left blank is not sent.
    expect(dsarApi.createDsar.mock.calls[0][0]).toEqual({
      application_id: 'app-1', principal_name: 'Meera', principal_email: null, type: 'Access', language: 'en', source: 'web_form', purposes: []
    });
    expect(screen.getByRole('dialog', { name: 'Log new request' })).toBeTruthy();
  });
});

describe('DSAR desk — bulk actions', () => {
  it('TC-BULK-04 bulk "Start work" and "Reject" (with a reason) send the record ids; a move the workflow refuses is listed in words', async () => {
    const user = userEvent.setup();
    dsarApi.bulkTransitionDsars.mockResolvedValueOnce({
      results: [
        { id: 'r1', ok: true, record: { status: 'in_progress' } },
        { id: 'r2', ok: false, error: { code: 'STATE_TRANSITION_INVALID', message: 'Illegal transition in_progress → in_progress' } }
      ],
      succeeded: 1,
      failed: 1
    });
    renderDesk();
    await screen.findByRole('row', { name: /Rahul Mehta/ });
    await user.click(screen.getByRole('checkbox', { name: 'Select row DSAR-0001' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row DSAR-0002' }));
    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    expect(within(bar).getAllByRole('button').map((button) => button.textContent.trim())).toEqual(['Start work', 'Reject', 'Clear selection']);

    await user.click(within(bar).getByRole('button', { name: 'Start work' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Start work on 2 requests?' });
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(dialog).getByRole('button', { name: 'Start work on 2 requests' }));
    await waitFor(() => expect(toastMock).toHaveBeenCalled());
    expect(dsarApi.bulkTransitionDsars).toHaveBeenCalledWith({ ids: ['r1', 'r2'], to: 'in_progress' });
    const [line, options] = toastMock.mock.calls[0];
    expect(line).toBe('1 updated · 1 not changed');
    expect(render(options.description).container.textContent).toBe("DSAR-0002: can't move from in progress to in progress");
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).toBeNull();

    dsarApi.bulkTransitionDsars.mockResolvedValueOnce({ results: [{ id: 'r1', ok: true, record: {} }], succeeded: 1, failed: 0 });
    await user.click(screen.getByRole('checkbox', { name: 'Select row DSAR-0001' }));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Reject' }));
    const reject = await screen.findByRole('alertdialog', { name: 'Reject 1 request?' });
    expect(within(reject).getByRole('button', { name: 'Reject 1 request' }).disabled).toBe(true);
    await typeInto(user, within(reject).getByLabelText('Reason *'), 'Duplicate');
    await user.click(within(reject).getByRole('button', { name: 'Reject 1 request' }));
    await waitFor(() => expect(toastMock).toHaveBeenLastCalledWith('1 updated'));
    expect(dsarApi.bulkTransitionDsars).toHaveBeenLastCalledWith({ ids: ['r1'], to: 'rejected', comment: 'Duplicate' });
  });

  it('TC-BULK-06 without the DSAR permission no request can be ticked; a Support Agent has no bulk Reject', async () => {
    const user = userEvent.setup();
    renderDesk({ role: 'noDsar' });
    await screen.findByRole('row', { name: /Rahul Mehta/ });
    expect(screen.queryByRole('checkbox', { name: 'Select all rows' })).toBeNull();
    cleanup();

    renderDesk({ role: 'supportAgent' });
    await screen.findByRole('row', { name: /Rahul Mehta/ });
    await user.click(screen.getByRole('checkbox', { name: 'Select row DSAR-0001' }));
    expect(within(screen.getByRole('region', { name: 'Bulk actions' })).queryByRole('button', { name: 'Reject' })).toBeNull();
  });
});

describe('DSAR desk — moving a request on', () => {
  it('TC-DSAR-03 "Send & mark responded" (offered when the row allows responded) confirms, posts the draft to /respond and refetches', async () => {
    const user = userEvent.setup();
    page.requests.push(request({ id: 'DSAR-0004', record_id: 'r4', name: 'Kiran Das', status: 'in_progress', allowed_transitions: ['responded', 'rejected'], draft: 'Dear Kiran, here is your data.' }));
    dsarApi.respondDsar.mockResolvedValue({ id: 'r4', status: 'responded' });
    renderDesk();
    // A new request is not offered it yet: work starts first.
    await selectRequest(user, 'Rahul Mehta');
    expect(within(detailPanel()).queryByRole('button', { name: 'Send & mark responded' })).toBeNull();

    await selectRequest(user, 'Kiran Das');
    await user.click(within(detailPanel()).getByRole('button', { name: 'Send & mark responded' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm.textContent).toContain('The desk does not email the principal');
    const loadsBefore = uiApi.getPage.mock.calls.length;
    await user.click(within(confirm).getByRole('button', { name: 'Send & mark responded' }));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('DSAR-0004 marked responded'));
    expect(dsarApi.respondDsar).toHaveBeenCalledWith('r4', { response_text: 'Dear Kiran, here is your data.' });
    expect(uiApi.getPage.mock.calls.length).toBe(loadsBefore + 1);
  });

  it('TC-DSAR-04 the row\'s allowed moves: "Start work" and "Reject" with a required reason; a refusal shows the server message', async () => {
    const user = userEvent.setup();
    dsarApi.transitionDsar.mockResolvedValueOnce({ id: 'r1', status: 'in_progress' });
    renderDesk();
    await selectRequest(user, 'Rahul Mehta');
    await user.click(within(detailPanel()).getByRole('button', { name: 'Start work' }));
    await waitFor(() => expect(toastMock).toHaveBeenCalledWith('DSAR-0001 is in progress'));
    expect(dsarApi.transitionDsar).toHaveBeenCalledWith('r1', { to: 'in_progress' });

    await user.click(within(detailPanel()).getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('alertdialog');
    const confirmButton = within(dialog).getByRole('button', { name: 'Reject request' });
    expect(confirmButton.disabled).toBe(true);
    await typeInto(user, within(dialog).getByLabelText('Reason *'), 'Identity could not be verified');
    dsarApi.transitionDsar.mockRejectedValueOnce({ response: { data: { error: { code: 'STATE_TRANSITION_INVALID', message: 'Illegal transition responded → rejected' } } } });
    await user.click(confirmButton);
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('Illegal transition responded → rejected'));
    expect(dsarApi.transitionDsar).toHaveBeenLastCalledWith('r1', { to: 'rejected', comment: 'Identity could not be verified' });
    // A refused write leaves the dialog open, so it can be tried again or cancelled.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    // In progress: no "Start work"; with no draft, sending is off and says why.
    await selectRequest(user, 'Anita Rao');
    expect(within(detailPanel()).queryByRole('button', { name: 'Start work' })).toBeNull();
    expect(within(detailPanel()).getByRole('button', { name: 'Send & mark responded' }).disabled).toBe(true);
  });

  it('TC-DSAR-05 a responded request offers nothing; a Support Agent cannot reject; without the DSAR permission nothing is offered', async () => {
    const user = userEvent.setup();
    renderDesk({ route: '/dsar?view=all' });
    await selectRequest(user, 'Vikram Shah');
    for (const name of ['Start work', 'Reject', 'Send & mark responded']) {
      expect(within(detailPanel()).queryByRole('button', { name })).toBeNull();
    }
    cleanup();

    renderDesk({ role: 'supportAgent' });
    await selectRequest(user, 'Rahul Mehta');
    expect(within(detailPanel()).getByRole('button', { name: 'Start work' })).toBeTruthy();
    expect(within(detailPanel()).queryByRole('button', { name: 'Reject' })).toBeNull();
    cleanup();

    renderDesk({ role: 'noDsar' });
    await selectRequest(user, 'Rahul Mehta');
    expect(screen.queryByRole('button', { name: 'Log new request' })).toBeNull();
    expect(within(detailPanel()).queryByRole('button', { name: 'Start work' })).toBeNull();
    expect(within(detailPanel()).queryByRole('button', { name: 'Send & mark responded' })).toBeNull();
  });
});

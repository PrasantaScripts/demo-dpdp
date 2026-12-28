// The Consent vault page (/vault, docs/SCREEN_SPECS.md §16): the vault on its
// own screen, for people who only work on consent. Monitor keeps its card; this
// is the same record, full width, as a desk: the register of purposes (or PII
// types) on the left and the people behind the selected one on the right.
//
// It reads the same endpoints as the Monitor card, so nothing here needs the
// server to change: /consent/summary, the two drill-downs (paged with
// limit/offset), search, a person's history, their receipt, and — for people
// who may record consent — POST /consent/admin-event (ui_spec.md §3).
//
// T-VAULT-96 .. T-VAULT-110. T-VAULT-95 (the sidebar entry) is in
// Sidebar.test.jsx; T-VAULT-111 (Monitor's link here) in MonitorVaultPlacement.test.jsx.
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

const SUMMARY = {
  total_consents: 5,
  applications: [{ id: 'app-1', name: 'Electronics market' }],
  purposes: [
    {
      purpose_key: 'kyc_verification', title: 'KYC verification', count: 3, withdrawn: 1,
      pii_types: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years (RBI)'
    },
    {
      purpose_key: 'payment_processing', title: 'Payment processing', count: 2, withdrawn: 0,
      pii_types: ['CardLastFourDigits'], retention_text: '7 years'
    }
  ],
  pii_cloud: [
    { pii_type: 'AadhaarNumber', category: 'Government ID', count: 3 },
    { pii_type: 'PANNumber', category: 'Government ID', count: 3 },
    { pii_type: 'CardLastFourDigits', category: 'Financial', count: 2 }
  ]
};

const EMPTY_SUMMARY = { total_consents: 0, applications: [], purposes: [], pii_cloud: [] };

function person(index, fields = {}) {
  return {
    principal_id: `u-${index}`, external_user_id: `vault-test-${index}`, name: `Person ${index}`,
    masked_email: `p${index}•••@example.com`, purpose_key: 'kyc_verification',
    status: 'accepted', state: 'active', channel: 'web', occurred_at: '2026-09-27T08:00:00Z', ...fields
  };
}

const RAHUL = person(1, { name: 'Rahul Das', masked_email: 'ra•••@example.com' });
const MEERA = person(2, { name: 'Meera Banerjee', status: 'withdrawn', state: 'withdrawn', channel: 'app' });

const HISTORY = [
  { decision: 'withdrawn', purpose_key: 'kyc_verification', channel: 'web', occurred_at: '2026-09-28T08:00:00Z', screen_id: 'SCR-002', screen_version: 2 },
  { decision: 'accepted', purpose_key: 'kyc_verification', channel: 'web', occurred_at: '2026-09-27T08:00:00Z', screen_id: 'SCR-002', screen_version: 2 }
];

let summary;
let summaryFails;
// Purpose key → { active, withdrawn, people }: what the purpose drill-down serves.
let purposeData;

function purposeDrill(purposeKey, params = {}) {
  const entry = purposeData[purposeKey];
  const purpose = SUMMARY.purposes.find((candidate) => candidate.purpose_key === purposeKey);
  const offset = params.offset || 0;
  const limit = params.limit || 50;
  return {
    purpose_key: purposeKey, title: purpose?.title || purposeKey,
    active: entry.active, withdrawn: entry.withdrawn, retention_text: purpose?.retention_text || '',
    principals: entry.people.slice(offset, offset + limit)
  };
}

vi.mock('../src/api/consent.api.js', () => ({
  consentSummary: vi.fn(async () => {
    if (summaryFails) throw new Error('vault offline');
    return structuredClone(summary);
  }),
  purposePrincipals: vi.fn(async (purposeKey, params) => structuredClone(purposeDrill(purposeKey, params))),
  piiPrincipals: vi.fn(async (code) => ({
    pii_type: code, consents: 3, purposes: 1, withdrawn: 0,
    principals: [person(7, { name: 'Pallavi Sen', purpose_key: 'kyc_verification' })]
  })),
  principalSearch: vi.fn(async () => [{
    id: 'u-1', principal_id: 'u-1', name: 'Rahul Das', masked_email: 'ra•••@example.com', external_user_id: 'vault-test-1',
    purposes: [{ purpose_key: 'kyc_verification', current: 'accepted' }]
  }]),
  principalHistory: vi.fn(async () => structuredClone(HISTORY)),
  principalReceiptText: vi.fn(async () => 'CONSENT RECEIPT\nRahul Das'),
  adminEvent: vi.fn(async (body) => ({ event_id: 99, ...body, current: body.decision }))
}));

const consentApi = await import('../src/api/consent.api.js');
const { VaultPage } = await import('../src/features/vault/VaultPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

let userCount = 0;
function makeStore({ permissions, appId }) {
  userCount += 1;
  const user = { id: `vault-user-${userCount}`, roles: [{ role: 'DPO' }], permissions };
  const apps = [{ id: 'app-1', name: 'Electronics market' }, { id: 'app-2', name: 'apnaMarket' }];
  return configureStore({
    reducer: {
      auth: () => ({ user }),
      // The shell's application switcher, reduced to the one action the tests need.
      session: (state = { currentAppId: appId, appList: apps }, action) => (
        action.type === 'test/switchApp' ? { ...state, currentAppId: action.payload } : state
      )
    }
  });
}

function renderVault({ permissions = ['consent_record'], route = '/vault', appId = 'app-1' } = {}) {
  const store = makeStore({ permissions, appId });
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TooltipProvider><VaultPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
  return { ...view, store };
}

function detailPanel() {
  return document.querySelector('[data-slot="detail-panel"]');
}

async function detailTitleIs(title) {
  await waitFor(() => expect(within(detailPanel()).getByRole('heading', { level: 2 }).textContent).toBe(title));
}

/** The table of people inside the detail panel, once it has loaded. */
async function peopleTable() {
  const panel = await waitFor(() => {
    const found = detailPanel();
    expect(found).toBeTruthy();
    return found;
  });
  return within(panel).findByRole('table', { name: /people/i });
}

function figure(key) {
  return document.querySelector(`[data-metric="${key}"]`);
}

/** The open side sheet (a Radix dialog portalled to <body>). */
function openSheet() {
  return screen.getByRole('dialog');
}

// The wide split takes every pointerdown in jsdom (see DsarDesk.test.jsx): focus, then type.
async function typeInto(user, field, text) {
  field.focus();
  await user.keyboard(text);
}

const originalMatchMedia = window.matchMedia;
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;
beforeEach(() => {
  summary = structuredClone(SUMMARY);
  summaryFails = false;
  purposeData = {
    kyc_verification: { active: 3, withdrawn: 1, people: [RAHUL, MEERA] },
    payment_processing: { active: 2, withdrawn: 0, people: [person(3, { name: 'Arjun Rao', purpose_key: 'payment_processing' })] }
  };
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
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

describe('Consent vault page — the figures and the register', () => {
  it('T-VAULT-96 reads /consent/summary for the shell\'s application and shows its figures', async () => {
    renderVault();

    await waitFor(() => expect(figure('consents').textContent).toContain('5'));
    expect(consentApi.consentSummary).toHaveBeenCalledWith({ application_id: 'app-1' });
    expect(figure('withdrawals').textContent).toContain('1');
    // One withdrawn out of six answers (5 accepted + 1 withdrawn).
    expect(figure('rate').textContent).toContain('16.7');
    expect(figure('purposes').textContent).toContain('2');
    expect(figure('purposes').textContent).toContain('3 PII types');
    // Never the demo numbers the seed used to carry.
    expect(document.body.textContent).not.toContain('4,353');
  });

  it('T-VAULT-97 lists every purpose with its counts and opens the first one beside the list', async () => {
    renderVault();

    const kycRow = await screen.findByRole('row', { name: /^KYC verification/ });
    expect(kycRow.textContent).toContain('3');
    expect(kycRow.textContent).toContain('1');
    expect(screen.getByRole('row', { name: /^Payment processing/ })).toBeTruthy();

    await detailTitleIs('KYC verification');
    await waitFor(() => expect(consentApi.purposePrincipals).toHaveBeenCalledWith(
      'kyc_verification', { application_id: 'app-1', limit: 50, offset: 0 }
    ));
    const table = await peopleTable();
    expect(within(table).getByText('Rahul Das')).toBeTruthy();
    expect(within(table).getByText('Meera Banerjee')).toBeTruthy();
    // The purpose's own facts sit above its people.
    expect(within(detailPanel()).getByText('8 years (RBI)')).toBeTruthy();
    expect(within(detailPanel()).getByTitle('AadhaarNumber')).toBeTruthy();
  });

  it('T-VAULT-98 selecting another purpose loads the people behind that one', async () => {
    const user = userEvent.setup();
    renderVault();
    await detailTitleIs('KYC verification');

    await user.click(await screen.findByRole('row', { name: /^Payment processing/ }));

    await detailTitleIs('Payment processing');
    await waitFor(() => expect(consentApi.purposePrincipals).toHaveBeenLastCalledWith(
      'payment_processing', { application_id: 'app-1', limit: 50, offset: 0 }
    ));
    expect(within(await peopleTable()).getByText('Arjun Rao')).toBeTruthy();
  });

  it('T-VAULT-99 "By PII type" lists each PII type with the purposes collecting it, and drills into one', async () => {
    const user = userEvent.setup();
    renderVault();
    await detailTitleIs('KYC verification');

    await user.click(screen.getByRole('radio', { name: /By PII type/ }));

    const aadhaarRow = await screen.findByRole('row', { name: /^Aadhaar number/i });
    expect(aadhaarRow.textContent).toContain('KYC verification');
    expect(aadhaarRow.textContent).toContain('Government ID');
    await user.click(screen.getByRole('row', { name: /^Card last four digits/i }));

    await waitFor(() => expect(consentApi.piiPrincipals).toHaveBeenLastCalledWith(
      'CardLastFourDigits', { application_id: 'app-1', limit: 50, offset: 0 }
    ));
    expect(within(await peopleTable()).getByText('Pallavi Sen')).toBeTruthy();
  });

  it('T-VAULT-100 a link with ?by=pii&sel= opens that PII type directly', async () => {
    renderVault({ route: '/vault?by=pii&sel=PANNumber' });

    await waitFor(() => expect(consentApi.piiPrincipals).toHaveBeenCalledWith(
      'PANNumber', { application_id: 'app-1', limit: 50, offset: 0 }
    ));
    expect(screen.getByRole('radio', { name: /By PII type/ }).getAttribute('aria-checked')).toBe('true');
  });

  it('T-VAULT-101 pages through the people 50 at a time', async () => {
    const user = userEvent.setup();
    const many = [];
    for (let index = 1; index <= 60; index += 1) many.push(person(100 + index));
    purposeData.kyc_verification = { active: 60, withdrawn: 0, people: many };
    renderVault();

    await peopleTable();
    expect(within(detailPanel()).getByText('1–50 of 60')).toBeTruthy();
    expect(within(detailPanel()).getByRole('button', { name: 'Previous' }).disabled).toBe(true);

    await user.click(within(detailPanel()).getByRole('button', { name: 'Next' }));

    await waitFor(() => expect(consentApi.purposePrincipals).toHaveBeenLastCalledWith(
      'kyc_verification', { application_id: 'app-1', limit: 50, offset: 50 }
    ));
    await waitFor(() => expect(within(detailPanel()).getByText('51–60 of 60')).toBeTruthy());
    expect(within(detailPanel()).getByRole('button', { name: 'Next' }).disabled).toBe(true);
  });
});

describe('Consent vault page — one person', () => {
  it('T-VAULT-102 a person\'s row opens their history, every action newest first', async () => {
    const user = userEvent.setup();
    renderVault();
    const table = await peopleTable();

    await user.click(within(table).getByText('Rahul Das'));

    await waitFor(() => expect(consentApi.principalHistory).toHaveBeenCalledWith('u-1'));
    const sheet = openSheet();
    expect(within(sheet).getByRole('heading', { name: 'Rahul Das' })).toBeTruthy();
    const historyRows = await within(sheet).findAllByRole('row');
    // Header row, then withdrawn (28 Sep) before accepted (27 Sep).
    expect(historyRows[1].textContent).toContain('2026-09-28');
    expect(historyRows[1].textContent.toLowerCase()).toContain('withdrawn');
    expect(historyRows[2].textContent.toLowerCase()).toContain('accepted');
  });

  it('T-VAULT-103 "Download receipt" saves the signed receipt as a text file', async () => {
    const user = userEvent.setup();
    URL.createObjectURL = vi.fn(() => 'blob:receipt');
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderVault();
    await user.click(within(await peopleTable()).getByText('Rahul Das'));

    await user.click(await within(openSheet()).findByRole('button', { name: /Download receipt/ }));

    await waitFor(() => expect(consentApi.principalReceiptText).toHaveBeenCalledWith('u-1'));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    const anchor = clickSpy.mock.instances[0];
    expect(anchor.download).toBe('consent-receipt-vault-test-1.txt');
    clickSpy.mockRestore();
  });

  it('T-VAULT-104 searching opens the matches, and a match opens that person\'s history', async () => {
    const user = userEvent.setup();
    renderVault();
    await peopleTable();

    await typeInto(user, screen.getByPlaceholderText('Find a principal by name, email or ID…'), 'Rahul{Enter}');

    await waitFor(() => expect(consentApi.principalSearch).toHaveBeenCalledWith('Rahul'));
    const results = openSheet();
    expect(within(results).getByRole('heading', { name: 'Principals matching "Rahul"' })).toBeTruthy();

    await user.click(within(results).getByRole('button', { name: /Rahul Das/ }));

    await waitFor(() => expect(consentApi.principalHistory).toHaveBeenCalledWith('u-1'));
    await waitFor(() => expect(within(openSheet()).getByRole('heading', { name: 'Rahul Das' })).toBeTruthy());
  });

  it('T-VAULT-105 a search under two characters asks for nothing and says nobody matches', async () => {
    const user = userEvent.setup();
    renderVault();
    await peopleTable();

    await typeInto(user, screen.getByPlaceholderText('Find a principal by name, email or ID…'), 'R{Enter}');

    expect(within(openSheet()).getByText('Nobody in the vault matches that.')).toBeTruthy();
    expect(consentApi.principalSearch).not.toHaveBeenCalled();
  });
});

describe('Consent vault page — states', () => {
  it('T-VAULT-106 an empty vault says so and points to where consent comes from', async () => {
    summary = EMPTY_SUMMARY;
    renderVault();

    expect(await screen.findByText('No consents in the vault yet')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open consent manager' }).getAttribute('href')).toBe('/consent');
    expect(consentApi.purposePrincipals).not.toHaveBeenCalled();
  });

  it('T-VAULT-107 a failed read shows an error with Retry, and Retry reads again', async () => {
    const user = userEvent.setup();
    summaryFails = true;
    renderVault();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('The consent vault could not be read.');
    expect(consentApi.consentSummary).toHaveBeenCalledTimes(1);

    summaryFails = false;
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(consentApi.consentSummary).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('row', { name: /^KYC verification/ })).toBeTruthy();
  });

  it('T-VAULT-108 switching application in the shell reads the vault for the new one', async () => {
    const { store } = renderVault();
    await detailTitleIs('KYC verification');

    store.dispatch({ type: 'test/switchApp', payload: 'app-2' });

    await waitFor(() => expect(consentApi.consentSummary).toHaveBeenLastCalledWith({ application_id: 'app-2' }));
  });
});

describe('Consent vault page — recording a decision (ui_spec.md §3)', () => {
  it('T-VAULT-109 someone who may record consent can add an offline decision, with a note', async () => {
    const user = userEvent.setup();
    renderVault({ permissions: ['consent_record'] });
    await user.click(within(await peopleTable()).getByText('Rahul Das'));
    const sheet = openSheet();
    await within(sheet).findAllByRole('row');

    await user.selectOptions(within(sheet).getByLabelText('Purpose'), 'payment_processing');
    await user.click(within(sheet).getByRole('radio', { name: 'Withdrawn' }));
    await user.click(within(sheet).getByRole('button', { name: 'Record decision' }));

    // The note is required: it is the only record of why.
    expect(within(sheet).getByText('Write why this decision is being recorded.')).toBeTruthy();
    expect(consentApi.adminEvent).not.toHaveBeenCalled();

    await typeInto(user, within(sheet).getByLabelText('Note'), 'Withdrew by phone, ticket 4411');
    await user.click(within(sheet).getByRole('button', { name: 'Record decision' }));

    await waitFor(() => expect(consentApi.adminEvent).toHaveBeenCalledWith({
      principal_id: 'u-1', purpose_key: 'payment_processing', decision: 'withdrawn', note: 'Withdrew by phone, ticket 4411'
    }));
    expect(toastMock).toHaveBeenCalledWith('Decision recorded');
    // The history and the figures are read again, so the new decision shows.
    await waitFor(() => expect(consentApi.principalHistory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(consentApi.consentSummary).toHaveBeenCalledTimes(2));
  });

  it('T-VAULT-110 without the "Record consent" permission there is no way to record a decision', async () => {
    const user = userEvent.setup();
    renderVault({ permissions: ['dsar'] });
    await user.click(within(await peopleTable()).getByText('Rahul Das'));
    const sheet = openSheet();
    await within(sheet).findAllByRole('row');

    expect(within(sheet).queryByRole('button', { name: 'Record decision' })).toBeNull();
    // Reading stays open to them: the receipt is part of the record.
    expect(within(sheet).getByRole('button', { name: /Download receipt/ })).toBeTruthy();
  });
});

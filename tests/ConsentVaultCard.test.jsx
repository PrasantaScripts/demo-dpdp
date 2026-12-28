// The Consent Record Vault card on the Monitor page.
//
// It used to draw fixtures: the 4,353 consents in the screenshots were demo
// numbers, and the Search button said so. This drives the live one, which
// reads the same endpoints the vault API serves.
//
// T-VAULT-74 .. T-VAULT-80. T-VAULT-40 .. T-VAULT-48 moved here from the
// tests of the unrouted vault page (features/consent/ConsentPage.jsx), which
// the owner had deleted (Q8 / review R-28, 2026-11-28): this card is where the
// vault lives now. Its application is the shell's (T-VAULT-76), so the old
// page's own application picker became the sidebar switcher's choice.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

const SUMMARY = {
  total_consents: 5,
  applications: [{ id: 'app-1', name: 'Electronics market' }, { id: 'app-2', name: 'apnaMarket' }],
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
    { pii_type: 'AadhaarNumber', category: 'Government ID', count: 3, withdrawn: 0 },
    { pii_type: 'CardLastFourDigits', category: 'Financial', count: 0, withdrawn: 2 }
  ]
};

const PURPOSE_DRILL = {
  purpose_key: 'kyc_verification', title: 'KYC verification',
  active: 3, withdrawn: 1, retention_text: '8 years (RBI)',
  principals: [
    {
      principal_id: 'u-1', external_user_id: 'vault-test-1', name: 'Rahul Das', masked_email: 'ra•••@example.com',
      purpose_key: 'kyc_verification', status: 'accepted', state: 'active', channel: 'web',
      occurred_at: '2026-09-27T08:00:00Z', screen_display_id: 'SCR-002', screen_version: 2
    },
    {
      principal_id: 'u-2', external_user_id: 'vault-test-2', name: 'Meera Banerjee', masked_email: 'me•••@gmail.com',
      purpose_key: 'kyc_verification', status: 'withdrawn', state: 'withdrawn', channel: 'app',
      occurred_at: '2026-09-20T08:00:00Z', screen_display_id: 'SCR-002', screen_version: 2
    }
  ]
};

const PII_DRILL = {
  pii_type: 'AadhaarNumber', consents: 3, purposes: 1, withdrawn: 1,
  principals: [{
    principal_id: 'u-1', external_user_id: 'vault-test-1', name: 'Rahul Das', masked_email: 'ra•••@example.com',
    purpose_key: 'kyc_verification', status: 'accepted', state: 'active', channel: 'web',
    occurred_at: '2026-09-27T08:00:00Z'
  }]
};

const MATCHES = [{
  id: 'u-1', principal_id: 'u-1', name: 'Rahul Das',
  masked_email: 'ra•••@example.com', external_user_id: 'vault-test-1',
  purposes: [{ purpose_key: 'kyc_verification', current: 'accepted' }]
}];

const HISTORY = [
  { decision: 'withdrawn', purpose_key: 'kyc_verification', items: [], channel: 'web', language: 'en',
    occurred_at: '2026-09-28T08:00:00Z', screen_id: 'SCR-002', screen_version: 2 },
  { decision: 'accepted', purpose_key: 'kyc_verification', items: [], channel: 'web', language: 'en',
    occurred_at: '2026-09-27T08:00:00Z', screen_id: 'SCR-002', screen_version: 2 }
];

const calls = { summary: [], purpose: [], pii: [], search: [], history: [] };
let summaryFails = false;

vi.mock('../src/api/consent.api.js', () => ({
  consentSummary: vi.fn(async (params) => {
    calls.summary.push(params);
    if (summaryFails) throw new Error('nope');
    return structuredClone(SUMMARY);
  }),
  principalSearch: vi.fn(async (q) => { calls.search.push(q); return structuredClone(MATCHES); }),
  purposePrincipals: vi.fn(async (key, params) => { calls.purpose.push([key, params]); return structuredClone(PURPOSE_DRILL); }),
  piiPrincipals: vi.fn(async (code, params) => { calls.pii.push([code, params]); return structuredClone(PII_DRILL); }),
  principalHistory: vi.fn(async (id) => { calls.history.push(id); return structuredClone(HISTORY); })
}));

// The application comes from the shell's own switcher, not from a second one
// inside the card.
let currentAppId = 'app-1';
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({
    session: {
      currentAppId,
      appList: [{ id: 'app-1', name: 'Electronics market' }, { id: 'app-2', name: 'apnaMarket' }]
    }
  })
}));

const { ConsentVaultCard } = await import('../src/features/monitor/ConsentVaultCard.jsx');

let container;
let root;

async function render() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => { root.render(<ConsentVaultCard />); });
  await act(async () => { await Promise.resolve(); });
}

const text = () => document.body.textContent;
const byRole = (selector, needle) => [...container.querySelectorAll(selector)]
  .find((el) => el.textContent.includes(needle));

beforeEach(() => {
  calls.summary = []; calls.purpose = []; calls.pii = []; calls.search = []; calls.history = [];
  summaryFails = false;
  currentAppId = 'app-1';
});
afterEach(async () => {
  await act(async () => { root?.unmount(); });
  container?.remove();
});

describe('Monitor vault card — real numbers', () => {
  it('T-VAULT-74 shows the purposes and the total from the API, not from fixtures', async () => {
    await render();

    expect(text()).toContain('KYC verification');
    expect(text()).toContain('Payment processing');
    expect(text()).toContain('5');
    // The fixture numbers must not appear.
    expect(text()).not.toContain('4,353');
    expect(text()).not.toContain('Account creation & profile management');
  });

  it('T-VAULT-75 shows the PII chips with their counts', async () => {
    await render();

    expect(text()).toContain('AadhaarNumber');
    expect(text()).toContain('CardLastFourDigits');
  });

  it('T-VAULT-76 has no picker of its own, and reads the application the shell is on', async () => {
    currentAppId = 'app-2';
    await render();

    // The sidebar already switches application. A second picker beside it was
    // a way to show one application while the shell said another.
    expect(container.querySelector('select')).toBeNull();
    expect(calls.summary[0]).toEqual({ application_id: 'app-2' });
    expect(text()).toContain('apnaMarket');
  });
});

describe('Monitor vault card — clicking through', () => {
  it('T-VAULT-77 a purpose opens the people behind it', async () => {
    await render();

    await act(async () => { byRole('button', 'KYC verification').click(); });
    await act(async () => { await Promise.resolve(); });

    expect(calls.purpose[0][0]).toBe('kyc_verification');

    // A table, the way the reference draws it: one row per record, with the
    // columns named once at the top.
    const headers = [...document.querySelectorAll('table th')].map((th) => th.textContent);
    expect(headers).toEqual(['Principal', 'Contact', 'Date', 'Channel', 'Status']);

    const firstRow = document.querySelector('table tbody tr');
    expect(firstRow.textContent).toContain('Rahul Das');
    expect(firstRow.textContent).toContain('ra•••@example.com');
    // The date reads as a date, not as a localised string.
    expect(firstRow.textContent).toContain('2026-09-27');
    expect(firstRow.textContent).toContain('web');
    // "accepted", not "active": the same word the record itself uses (migration 017).
    // Badges are sentence case since Phase 4 ("Accepted").
    expect(firstRow.textContent.toLowerCase()).toContain('accepted');
    expect(firstRow.textContent.toLowerCase()).not.toContain('active');

    // And the heading says which application and which purpose these are.
    expect(text()).toContain('Electronics market · 3 accepted · 1 withdrawn');
    expect(text()).toMatch(/KYC verification — who holds it now/i);
  });

  it('T-VL-04 a row opens that person\'s history, every action newest first', async () => {
    await render();
    await act(async () => { byRole('button', 'KYC verification').click(); });
    await act(async () => { await Promise.resolve(); });

    const firstRow = document.querySelector('table tbody tr');
    await act(async () => { firstRow.click(); });
    await act(async () => { await Promise.resolve(); });

    expect(calls.history).toEqual(['u-1']);
    const tables = [...document.querySelectorAll('table')];
    const historyTable = tables[tables.length - 1];
    const headers = [...historyTable.querySelectorAll('th')].map((th) => th.textContent);
    expect(headers).toEqual(['Date', 'Purpose', 'Channel', 'Screen', 'Status']);
    const historyRows = [...historyTable.querySelectorAll('tbody tr')].map((tr) => tr.textContent);
    expect(historyRows[0]).toContain('2026-09-28');
    expect(historyRows[0].toLowerCase()).toContain('withdrawn');
    expect(historyRows[1].toLowerCase()).toContain('accepted');
    expect(historyRows[1]).toContain('SCR-002 v2');
  });

  it('T-VAULT-78 a PII chip opens who it reaches', async () => {
    await render();

    await act(async () => { byRole('.chip-btn, button.piichip, button', 'AadhaarNumber').click(); });
    await act(async () => { await Promise.resolve(); });

    expect(calls.pii[0][0]).toBe('AadhaarNumber');
    expect(text()).toContain('1 purposes');

    const headers = [...document.querySelectorAll('table th')].map((th) => th.textContent);
    expect(headers).toEqual(['Principal', 'Contact', 'Date', 'Channel', 'Status']);
    expect(document.querySelector('table tbody tr').textContent).toContain('Rahul Das');
  });

  it('T-VAULT-79 the search finds a real person, and says so when it cannot', async () => {
    await render();

    const input = container.querySelector('input');
    // React tracks the value on the node, so a plain assignment is ignored.
    // The native setter is what a real keystroke goes through.
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    await act(async () => {
      setValue.call(input, 'rahul');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => { byRole('button', 'Search').click(); });
    await act(async () => { await Promise.resolve(); });

    expect(calls.search).toContain('rahul');
    expect(text()).toContain('vault-test-1');
  });
});

describe('Monitor vault card — when the vault cannot be read', () => {
  it('T-VAULT-80 says so rather than showing numbers that are not true', async () => {
    summaryFails = true;
    await render();

    expect(text()).toMatch(/could not|unavailable|failed/i);
    expect(text()).not.toContain('4,353');
  });
});

describe('Monitor vault card — how a record reads', () => {
  it('T-VAULT-83 accepted is green and withdrawn is red', async () => {
    await render();
    await act(async () => { byRole('button', 'KYC verification').click(); });
    await act(async () => { await Promise.resolve(); });

    // Status badges carry their tone in data-tone (StatusBadge / ToneBadge).
    const pills = [...document.querySelectorAll('table tbody [data-tone]')];
    expect(pills.map((p) => p.textContent.toLowerCase())).toEqual(['accepted', 'withdrawn']);
    expect(pills[0].dataset.tone).toBe('success');
    expect(pills[1].dataset.tone).toBe('critical');
  });

  it('T-VAULT-84 the principal column shows the person, not the internal id', async () => {
    await render();
    await act(async () => { byRole('button', 'KYC verification').click(); });
    await act(async () => { await Promise.resolve(); });

    const firstCell = document.querySelector('table tbody tr td');
    expect(firstCell.textContent).toBe('Rahul Das');
    expect(firstCell.textContent).not.toContain('vault-test-1');
  });

  it('T-VAULT-85 somebody with no name still has to be identifiable', async () => {
    PURPOSE_DRILL.principals[0].name = null;
    await render();
    await act(async () => { byRole('button', 'KYC verification').click(); });
    await act(async () => { await Promise.resolve(); });

    expect(document.querySelector('table tbody tr td').textContent).toBe('vault-test-1');
    PURPOSE_DRILL.principals[0].name = 'Rahul Das';
  });

  it('T-VAULT-86 a PII type people withdrew still shows, with the number they took back', async () => {
    await render();

    // Nobody holds CardLastFourDigits now, but it was asked for and refused.
    expect(text()).toContain('CardLastFourDigits');
    expect(text()).toContain('2 withdrawn');
  });
});

// ---- Moved from ConsentPage.test.jsx (the unrouted vault page) ------------

async function openPurposeRow(title) {
  await act(async () => { byRole('button', title).click(); });
  await act(async () => { await Promise.resolve(); });
}

async function openPiiChip(code) {
  await act(async () => { byRole('li button, button', code).click(); });
  await act(async () => { await Promise.resolve(); });
}

describe('Consent vault — the front screen (moved from the vault page)', () => {
  it('T-VAULT-40 shows every purpose with what is held and what was taken back', async () => {
    await render();
    const kyc = byRole('button', 'KYC verification');
    expect(kyc.textContent).toContain('3');
    expect(kyc.textContent).toContain('1 withdrawn');
    const payment = byRole('button', 'Payment processing');
    expect(payment.textContent).toContain('2');
    expect(payment.textContent).not.toContain('withdrawn');
    // The retention is in the purpose's drill-down.
    await openPurposeRow('KYC verification');
    expect(text()).toContain('retention: 8 years (RBI)');
  });

  it('T-VAULT-41 shows the PII chips with their counts', async () => {
    await render();
    expect(byRole('li button, button', 'AadhaarNumber').textContent).toContain('3');
    expect(byRole('li button, button', 'CardLastFourDigits').textContent).toContain('0 · 2 withdrawn');
  });

  it('T-VAULT-42 shows the total across the application', async () => {
    await render();
    expect(text()).toContain('5 consents');
    expect(text()).toContain('Electronics market');
  });
});

describe('Consent vault — the drill-downs (moved from the vault page)', () => {
  it('T-VAULT-43 clicking a purpose lists the people behind the number', async () => {
    await render();
    await openPurposeRow('KYC verification');

    expect(calls.purpose[0][0]).toBe('kyc_verification');
    const rows = [...document.querySelectorAll('table tbody tr')].map((row) => row.textContent);
    // One row per person: one who holds it, one who took it back, and how it arrived.
    expect(rows[0]).toContain('Rahul Das');
    expect(rows[0]).toContain('ra•••@example.com');
    expect(rows[0].toLowerCase()).toContain('accepted');
    expect(rows[0]).toContain('web');
    expect(rows[1]).toContain('Meera Banerjee');
    expect(rows[1].toLowerCase()).toContain('withdrawn');
    expect(rows[1]).toContain('app');
  });

  it('T-VAULT-44 clicking a PII chip lists who it reaches, and across how many purposes', async () => {
    await render();
    await openPiiChip('AadhaarNumber');

    expect(calls.pii[0][0]).toBe('AadhaarNumber');
    expect(text()).toContain('Rahul Das');
    expect(text()).toContain('3 consents across 1 purposes cover this PII type');
  });

  it('T-VAULT-45 the raw email never reaches the page', async () => {
    await render();
    await openPiiChip('AadhaarNumber');

    expect(text()).toContain('ra•••@example.com');
    expect(text()).not.toContain('rahul@');
    await openPurposeRow('KYC verification');
    expect(text()).toContain('me•••@gmail.com');
    expect(text()).not.toContain('meera@');
  });
});

describe('Consent vault — the application (moved from the vault page\'s own picker)', () => {
  it('T-VAULT-46 the application is the one the shell is on; with none chosen it reads every application', async () => {
    currentAppId = null;
    await render();
    // The old page started on "All applications": a tenant-wide read sends no application.
    expect(calls.summary[0]).toBeUndefined();
    expect(text()).toContain('All applications');
    expect(container.querySelector('select')).toBeNull();
  });

  it('T-VAULT-47 choosing one reads the vault for that application only', async () => {
    currentAppId = 'app-2';
    await render();
    expect(calls.summary.at(-1)).toEqual({ application_id: 'app-2' });
    expect(text()).toContain('apnaMarket');
  });

  it('T-VAULT-48 the drill-downs stay inside the chosen application', async () => {
    currentAppId = 'app-2';
    await render();
    await openPurposeRow('KYC verification');
    expect(calls.purpose.at(-1)[1]).toEqual({ application_id: 'app-2' });
    await openPiiChip('AadhaarNumber');
    expect(calls.pii.at(-1)[1]).toEqual({ application_id: 'app-2' });
  });
});

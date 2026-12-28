// Settings → Applications → "Generate notices" (2026-11-16): the same AI
// notice generation as the Notices page, started from one application's row.
// It finds that application's purposes with no notice — from the analysis
// graph and from its saved purposes — and generates one notice for each.
//
// T-GEN-32 .. T-GEN-35 (the panel itself: T-GEN-20 .. T-GEN-25).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let roles = ['OrgAdmin'];
vi.mock('react-redux', () => ({
  useDispatch: () => () => {},
  useSelector: (pick) => pick({ auth: { user: { roles: roles.map((role) => ({ role })) } } })
}));
vi.mock('../src/app/store.js', () => ({ setAppList: (list) => ({ type: 'setAppList', list }) }));
vi.mock('../src/api/applications.api.js', () => ({
  listApplications: vi.fn(async () => ({
    data: [
      { id: 'app-shop', name: 'Gen Shop', key: 'genshop', status: 'active', branding: { accent: 'teal' } },
      { id: 'app-old', name: 'Old App', key: 'oldapp', status: 'archived', branding: { accent: 'rose' } }
    ]
  }))
}));
let organization;
vi.mock('../src/api/settings.api.js', () => ({ getOrganization: vi.fn(async () => organization) }));
vi.mock('../src/api/ai.api.js', () => ({ getAiStatus: vi.fn(async () => ({ available: true })) }));
// Gen Shop: one purpose only in the analysis graph, two saved purposes, one
// of which already has a notice.
vi.mock('../src/api/ui.api.js', () => ({
  getPageFor: vi.fn(async () => ({
    needs_design: [{ key: 'OrderDelivery', consent_key: 'delivery', pii: ['Name', 'PhoneNumber'], retention: '90 days', covers: { purpose: 'Ships the order' } }]
  }))
}));
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => [
    { id: 'p1', key: 'marketing_emails', title: 'Marketing emails', pii_types: ['EmailAddress'] },
    { id: 'p2', key: 'user_authentication', title: 'User authentication', pii_types: ['EmailAddress'] }
  ])
}));
vi.mock('../src/api/notices.api.js', () => ({
  listNotices: vi.fn(async () => ({ data: [{ id: 'n1', code: 'NTC-001', purpose_key: 'UserAuthentication' }] })),
  generateNotice: vi.fn()
}));

const { ApplicationsTab } = await import('../src/features/settings/ApplicationsTab.jsx');
const uiApi = await import('../src/api/ui.api.js');
const consentApi = await import('../src/api/consent.api.js');
const noticesApi = await import('../src/api/notices.api.js');

let container;
let root;
beforeEach(() => {
  roles = ['OrgAdmin'];
  organization = {
    grievance_contact: { name: 'Priya Sharma', email: 'dpo@gen.example', phone: '' }
  };
  vi.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle() {
  for (let i = 0; i < 6; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  }
}
async function show() {
  await act(async () => { root.render(<MemoryRouter><ApplicationsTab /></MemoryRouter>); });
  await settle();
}
const rowOf = (name) => [...document.querySelectorAll('tr')].find((tr) => tr.textContent.includes(name));
const buttonIn = (element, pattern) => [...(element?.querySelectorAll('button') || [])].find((b) => pattern.test(b.textContent));

describe('Settings → Applications → Generate notices', () => {
  it('T-GEN-32 each active application has Generate notices; an archived one does not', async () => {
    await show();
    expect(buttonIn(rowOf('Gen Shop'), /Generate notices/)).toBeDefined();
    expect(buttonIn(rowOf('Gen Shop'), /Generate notices/).disabled).toBe(false);
    expect(buttonIn(rowOf('Old App'), /Generate notices/)).toBeUndefined();
  });

  it('T-GEN-33 opens for that application, listing only its purposes with no notice', async () => {
    await show();
    await act(async () => { buttonIn(rowOf('Gen Shop'), /Generate notices/).click(); });
    await settle();
    expect(uiApi.getPageFor).toHaveBeenCalledWith('notices', 'app-shop');
    expect(consentApi.listPurposes).toHaveBeenCalledWith({ application_id: 'app-shop' });
    expect(noticesApi.listNotices).toHaveBeenCalledWith({ application_id: 'app-shop' });
    const dialog = document.querySelector('[data-testid="generate-dialog"]');
    expect(document.querySelector('.modal h2, [data-overlay="dialog"] h2').textContent).toBe('Generate notices — Gen Shop');
    expect(dialog.textContent).toContain('Order delivery');
    expect(dialog.textContent).toContain('Marketing emails');
    // Already has a notice (saved under an older spelling of its key).
    expect(dialog.textContent).not.toContain('User authentication');
    // One card per purpose, with how many data items it covers.
    const cards = [...dialog.querySelectorAll('[data-testid="generate-purposes"] > div')].map((card) => card.textContent);
    expect(cards).toEqual(['Order delivery2 data items', 'Marketing emails1 data item']);
    expect(buttonIn(dialog, /Generate notices \(2\)/)).toBeDefined();
  });

  it('T-GEN-34 Generate makes the notices for that application, one at a time', async () => {
    noticesApi.generateNotice
      .mockResolvedValueOnce({ notice: { id: 'n2', code: 'NTC-002' }, translation_failures: [], failing_checks: [] })
      .mockResolvedValueOnce({ notice: { id: 'n3', code: 'NTC-003' }, translation_failures: [], failing_checks: [] });
    await show();
    await act(async () => { buttonIn(rowOf('Gen Shop'), /Generate notices/).click(); });
    await settle();
    const dialog = document.querySelector('[data-testid="generate-dialog"]');
    await act(async () => { buttonIn(dialog, /Generate notices \(2\)/).click(); });
    await settle();
    // The language pop-up: go with the default languages.
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle();
    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(2);
    expect(noticesApi.generateNotice.mock.calls[0][0]).toMatchObject({ application_id: 'app-shop', purpose_key: 'order_delivery' });
    expect(noticesApi.generateNotice.mock.calls[1][0]).toEqual({ application_id: 'app-shop', purpose_key: 'marketing_emails', languages: ['bn', 'hi'] });
    expect(document.querySelector('[data-testid="generate-progress"]').textContent).toMatch(/2 of 2 notices generated/);
  });

  it('T-GEN-35 someone who may not write notices has no Generate notices button', async () => {
    roles = ['SupportAgent'];
    await show();
    expect(buttonIn(rowOf('Gen Shop'), /Generate notices/)).toBeUndefined();
  });
});

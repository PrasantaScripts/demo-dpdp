// Notice design → Policies & legal (owner, 2026-12-22; docs/spec-deviations.md
// P-1..P-6): one set of documents per application — privacy policy, terms,
// cookie policy — each opt-in, a link to the customer's own page or a text
// written here (by hand or drafted by the AI), published by an approver; and
// the application's uses without consent, set on its purposes.
// T-* IDs appear verbatim in test titles.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, within, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { toastMock } = vi.hoisted(() => ({ toastMock: Object.assign(vi.fn(), { error: vi.fn() }) }));
vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: toastMock, Toaster: () => null }));
vi.mock('../src/hooks/usePageMeta.js', () => ({ usePageMeta: () => {} }));

function documentFor(kind, fields = {}) {
  const titles = { privacy: 'Privacy policy', terms: 'Terms & conditions', cookies: 'Cookie policy', legitimate_uses: 'Uses without consent' };
  return {
    kind, application_id: 'app-1', enabled: false, source: 'text', url: null,
    title_by_language: { en: titles[kind] }, body_by_language: { en: '' }, languages: ['en'],
    cookie_rows: [], generated: null, blanks: [], status: 'draft', version: 0, has_unpublished_changes: false,
    published: null, public_url: null, ...(kind === 'legitimate_uses' ? { uses_now: [], published_uses: [] } : {}), ...fields
  };
}

let documents;
let purposes;
vi.mock('../src/api/policies.api.js', () => ({
  listPolicies: vi.fn(async () => structuredClone(Object.values(documents))),
  savePolicy: vi.fn(async (kind, applicationId, fields) => {
    const saved = { ...documents[kind], ...fields };
    if (fields.body !== undefined) saved.body_by_language = { en: fields.body };
    documents[kind] = saved;
    return structuredClone(saved);
  }),
  translatePolicy: vi.fn(async (kind, applicationId, languages) => structuredClone({ ...documents[kind], languages: ['en', ...languages] })),
  generatePolicy: vi.fn(async (kind) => {
    const body = kind === 'terms'
      ? 'Terms & conditions\n\nCourts at [[CITY]] have jurisdiction.'
      : 'Privacy policy\n\nAcme Retail collects your Email Address.';
    documents[kind] = { ...documents[kind], source: 'text', body_by_language: { en: body }, blanks: kind === 'terms' ? ['[[CITY]]'] : [], generated: { by: 'ai', has_original: true } };
    return structuredClone(documents[kind]);
  }),
  restorePolicy: vi.fn(async (kind) => structuredClone(documents[kind])),
  publishPolicy: vi.fn(async (kind) => {
    documents[kind] = { ...documents[kind], status: 'published', version: 1, published: { version: 1, enabled: true, source: documents[kind].source } };
    return structuredClone(documents[kind]);
  })
}));
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => structuredClone(purposes)),
  listScreens: vi.fn(async () => [{ id: 's1', application_id: 'app-1', languages: { en: true, hi: true, bn: true }, status: 'published' }]),
  patchPurpose: vi.fn(async (id, body) => ({ ...purposes.find((p) => p.id === id), ...body })),
  createPurpose: vi.fn(async (body) => ({ id: 'p-new', status: 'active', ...body }))
}));

const policiesApi = await import('../src/api/policies.api.js');
const consentApi = await import('../src/api/consent.api.js');
const { PoliciesPage } = await import('../src/features/notices/policies/PoliciesPage.jsx');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');

vi.setConfig({ testTimeout: 30000 });

function renderPage({ permissions = ['content_edit', 'final_approval'] } = {}) {
  const store = configureStore({
    reducer: {
      auth: () => ({ user: { id: 'u1', roles: [{ role: 'DPO' }], permissions } }),
      session: () => ({ currentAppId: 'app-1', appList: [{ id: 'app-1', name: 'Acme Shop' }] })
    }
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/notices/policies']}>
        <TooltipProvider><PoliciesPage /></TooltipProvider>
      </MemoryRouter>
    </Provider>
  );
}

const card = (kind) => document.querySelector(`[data-policy-card="${kind}"]`);
async function typeInto(user, field, text) {
  await user.clear(field);
  if (text) await user.type(field, text);
}

beforeEach(() => {
  vi.clearAllMocks();
  documents = {
    privacy: documentFor('privacy'),
    terms: documentFor('terms'),
    cookies: documentFor('cookies'),
    legitimate_uses: documentFor('legitimate_uses')
  };
  purposes = [
    { id: 'p1', key: 'order_delivery', title: 'Order delivery', pii_types: ['PostalAddress'], retention_text: '8 years', status: 'active', lawful_basis: 'consent', legitimate_use_clause: null, legitimate_use_note: '' },
    { id: 'p2', key: 'marketing', title: 'Marketing', pii_types: ['EmailAddress'], retention_text: '12 months', status: 'active', lawful_basis: 'consent', legitimate_use_clause: null, legitimate_use_note: '' }
  ];
});
afterEach(() => cleanup());

describe('Policies & legal', () => {
  it('T-POL-40 the shell\'s application has four cards, read from the API; the tabs lead to Notices and here', async () => {
    renderPage();
    await waitFor(() => expect(card('privacy')).not.toBeNull());
    expect(policiesApi.listPolicies).toHaveBeenCalledWith('app-1');
    for (const kind of ['privacy', 'terms', 'cookies', 'legitimate_uses']) {
      expect(card(kind)).not.toBeNull();
      expect(within(card(kind)).getByText('Off')).toBeTruthy();
    }
    const tabs = screen.getByRole('navigation', { name: 'Notice design' });
    expect(within(tabs).getByRole('link', { name: 'Notices' }).getAttribute('href')).toBe('/notices');
    expect(within(tabs).getByRole('link', { name: 'Policies & legal' }).getAttribute('aria-current')).toBe('page');
  });

  it('T-POL-41 a link to the customer\'s own page: only https is saved', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(card('privacy')).not.toBeNull());
    const privacy = card('privacy');
    await user.click(within(privacy).getByRole('checkbox', { name: /Show on consent screens/ }));
    await user.click(within(privacy).getByRole('radio', { name: 'Link to our own page' }));
    await typeInto(user, within(privacy).getByLabelText('Page address'), 'http://acme.in/privacy');
    await user.click(within(privacy).getByRole('button', { name: 'Save draft' }));
    expect(within(privacy).getByText('Use a link that starts with https://')).toBeTruthy();
    expect(policiesApi.savePolicy).not.toHaveBeenCalled();

    await typeInto(user, within(privacy).getByLabelText('Page address'), 'https://acme.in/privacy');
    await user.click(within(privacy).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(policiesApi.savePolicy).toHaveBeenCalledWith('privacy', 'app-1',
      expect.objectContaining({ enabled: true, source: 'link', url: 'https://acme.in/privacy' })));
  });

  it('T-POL-42 an AI draft fills the text; its [[blanks]] stop Publish until they are filled', async () => {
    const user = userEvent.setup();
    documents.terms = documentFor('terms', { enabled: true });
    renderPage();
    await waitFor(() => expect(card('terms')).not.toBeNull());
    const terms = card('terms');
    await user.click(within(terms).getByRole('button', { name: /Generate a draft/ }));
    await waitFor(() => expect(policiesApi.generatePolicy).toHaveBeenCalledWith('terms', 'app-1'));
    const text = within(terms).getByLabelText('Text (English)');
    await waitFor(() => expect(text.value).toContain('[[CITY]]'));
    expect(within(terms).getByText(/Fill in the template blanks first: \[\[CITY\]\]/)).toBeTruthy();
    expect(within(terms).getByRole('button', { name: 'Publish' }).disabled).toBe(true);

    await typeInto(user, text, 'Terms & conditions\n\nCourts at Kolkata have jurisdiction.');
    await user.click(within(terms).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(within(terms).getByRole('button', { name: 'Publish' }).disabled).toBe(false));
    await user.click(within(terms).getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(policiesApi.publishPolicy).toHaveBeenCalledWith('terms', 'app-1'));
    await waitFor(() => expect(within(terms).getByText('Published v1')).toBeTruthy());
  });

  it('T-POL-43 the cookie policy is drafted only from the cookies listed; until one is, Generate waits', async () => {
    const user = userEvent.setup();
    documents.cookies = documentFor('cookies', { enabled: true });
    renderPage();
    await waitFor(() => expect(card('cookies')).not.toBeNull());
    const cookies = card('cookies');
    expect(within(cookies).getByRole('button', { name: /Generate a draft/ }).disabled).toBe(true);

    await user.click(within(cookies).getByRole('button', { name: 'Add a cookie' }));
    await user.type(within(cookies).getByLabelText('Cookie 1 name'), '_ga');
    await user.type(within(cookies).getByLabelText('Cookie 1 set by'), 'Google Analytics');
    await user.click(within(cookies).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(policiesApi.savePolicy).toHaveBeenCalledWith('cookies', 'app-1',
      expect.objectContaining({ cookie_rows: [{ name: '_ga', provider: 'Google Analytics', purpose: '', duration: '' }] })));
    expect(within(cookies).getByRole('button', { name: /Generate a draft/ }).disabled).toBe(false);
  });

  it('T-POL-44 only an Organization Admin or DPO publishes; others save drafts', async () => {
    documents.privacy = documentFor('privacy', { enabled: true, body_by_language: { en: 'We respect your privacy.' } });
    renderPage({ permissions: ['content_edit'] });
    await waitFor(() => expect(card('privacy')).not.toBeNull());
    const publish = within(card('privacy')).getByRole('button', { name: 'Publish' });
    expect(publish.disabled).toBe(true);
    expect(within(card('privacy')).getByText('Only an Organization Admin or a DPO can publish.')).toBeTruthy();
  });

  it('T-POL-45 Translate fills the languages the application\'s consent screens use', async () => {
    const user = userEvent.setup();
    documents.privacy = documentFor('privacy', { enabled: true, body_by_language: { en: 'We respect your privacy.' } });
    renderPage();
    await waitFor(() => expect(card('privacy')).not.toBeNull());
    await user.click(within(card('privacy')).getByRole('button', { name: /Translate/ }));
    await waitFor(() => expect(policiesApi.translatePolicy).toHaveBeenCalledWith('privacy', 'app-1', ['bn', 'hi']));
  });
});

describe('Uses without consent', () => {
  it('T-POL-46 a purpose is marked as a legitimate use with its clause; a refusal from the server is shown', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(card('legitimate_uses')).not.toBeNull());
    const uses = card('legitimate_uses');
    const row = within(uses).getByRole('row', { name: /Order delivery/ });
    await user.selectOptions(within(row).getByLabelText('Lawful basis for Order delivery'), 'legitimate_use');
    await user.selectOptions(within(row).getByLabelText('Section 7 clause for Order delivery'), '7(a)');
    await user.type(within(row).getByLabelText('Why, for Order delivery'), 'To deliver what you ordered');
    await user.click(within(row).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(consentApi.patchPurpose).toHaveBeenCalledWith('p1', {
      lawful_basis: 'legitimate_use', legitimate_use_clause: '7(a)', legitimate_use_note: 'To deliver what you ordered'
    }));

    consentApi.patchPurpose.mockRejectedValueOnce({ response: { data: { error: { message: 'It is asked for on consent screen SCR-001. Remove it from the screen first, then make it a legitimate use.' } } } });
    const marketing = within(uses).getByRole('row', { name: /Marketing/ });
    await user.selectOptions(within(marketing).getByLabelText('Lawful basis for Marketing'), 'legitimate_use');
    await user.selectOptions(within(marketing).getByLabelText('Section 7 clause for Marketing'), '7(a)');
    await user.click(within(marketing).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(within(uses).getByText(/asked for on consent screen SCR-001/)).toBeTruthy());
  });

  it('T-POL-46 a new use without consent is added as a purpose of its own', async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(card('legitimate_uses')).not.toBeNull());
    const uses = card('legitimate_uses');
    await user.click(within(uses).getByRole('button', { name: 'Add a use without consent' }));
    await user.type(within(uses).getByLabelText('Name'), 'Payroll');
    await user.selectOptions(within(uses).getByLabelText('Section 7 clause'), '7(i)');
    await user.type(within(uses).getByLabelText('Why'), 'To pay our staff');
    await user.type(within(uses).getByLabelText('How long it is kept'), '8 years after employment ends');
    await user.click(within(uses).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(consentApi.createPurpose).toHaveBeenCalledWith(expect.objectContaining({
      application_id: 'app-1', key: 'payroll', title: 'Payroll', retention_text: '8 years after employment ends',
      lawful_basis: 'legitimate_use', legitimate_use_clause: '7(i)', legitimate_use_note: 'To pay our staff'
    })));
  });
});

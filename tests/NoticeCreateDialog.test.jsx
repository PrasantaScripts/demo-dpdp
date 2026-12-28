// Renders the real New notice dialog and drives it the way a user does:
// open it, pick a purpose, pick another, type. Since 2026-11-16 the body is
// never filled from a template: Generate with AI writes it, or the user does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

// The signed-in user's roles; an App Admin unless a test says otherwise.
let roles = ['AppAdmin'];
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({
    auth: { organization: { name: 'Reddington-Demo' }, user: { roles: roles.map((role) => ({ role })) } },
    session: {}
  })
}));
// The Application and Purpose choices are the shadcn Select (review R-28); jsdom
// gets a native <select> stand-in (tests/support/simpleSelect.jsx).
vi.mock('../src/components/primitives/select.jsx', () => import('./support/simpleSelect.jsx'));
vi.mock('../src/api/applications.api.js', () => ({
  listApplications: vi.fn(async () => ({ data: [{ id: 'app-electronics', name: 'Electronics market' }] }))
}));
// Electronics market's own Purpose records — the dialog lists only these
// (the static catalogue it used to fall back to is gone, 2026-11-13).
const APP_PURPOSES = [
  { id: 'p-auth', key: 'user_authentication', title: 'User authentication', ropa_activity: 'AccountAndAuthentication',
    retention_text: 'Until account closure + 90 days', pii_types: ['Username', 'PasswordHash', 'LastLoginTime', 'LoginIPHistory'] },
  { id: 'p-profile', key: 'profile_management', title: 'Profile management', ropa_activity: 'AccountAndAuthentication',
    retention_text: 'Until you close your account', pii_types: ['Name', 'DateOfBirth', 'Gender', 'Photograph'] }
];
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => []),
  createPurpose: vi.fn(async (b) => b)
}));
// Settings → Organization: the DPO / Grievance Officer the draft names.
let grievanceContact = { name: 'Priya Sharma', email: 'dpo@reddington.in', phone: '' };
const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('../src/api/settings.api.js', () => ({
  getOrganization: vi.fn(async () => ({ grievance_contact: grievanceContact }))
}));
vi.mock('../src/api/notices.api.js', () => ({
  listNotices: vi.fn(async () => ({ data: [] })),
  createNotice: vi.fn(async (b) => ({ id: 'n1', code: 'NTC-002', ...b })),
  patchNotice: vi.fn(async (id, b) => ({ id, code: 'NTC-002', ...b })),
  publishNotice: vi.fn(async () => ({ id: 'n1', code: 'NTC-002' })),
  // The server's Translate: every ticked language, from the English.
  translateNotice: vi.fn(async (id) => {
    const { createNotice } = await import('../src/api/notices.api.js');
    const sent = createNotice.mock.calls.at(-1)[0];
    const body_by_language = { en: sent.body_by_language.en };
    for (const code of sent.translation_languages) if (code !== 'en') body_by_language[code] = `[${code}] ${sent.body_by_language.en}`;
    return { id, code: 'NTC-002', body_by_language, translated: sent.translation_languages.filter((c) => c !== 'en'), failures: [] };
  }),
  requestNoticeApproval: vi.fn(async (id) => ({ id, code: 'NTC-002', approval: { status: 'pending' } }))
}));

// Generate with AI (2026-11-16): set up, unless a test says otherwise.
let aiAvailable = true;
const AI_ANSWER = {
  body: 'Privacy notice — User authentication. Written by the AI.', failing_checks: [], attempts: 1,
  model: 'kimi-k3', cost: { usd: 0.04, inr: 3.8 }
};
vi.mock('../src/api/ai.api.js', () => ({
  getAiStatus: vi.fn(async () => ({ available: aiAvailable, model: 'kimi-k3' })),
  generateNoticeBody: vi.fn(async () => AI_ANSWER)
}));

// Imported after the mocks are registered.
const { NoticeCreateDialog } = await import('../src/features/notices/NoticeCreateDialog.jsx');
const aiApi = await import('../src/api/ai.api.js');
const consentApi = await import('../src/api/consent.api.js');
const noticesApi = await import('../src/api/notices.api.js');
const appsApi = await import('../src/api/applications.api.js');
const settingsApi = await import('../src/api/settings.api.js');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

beforeEach(() => {
  roles = ['AppAdmin'];
  aiAvailable = true;
  aiApi.generateNoticeBody.mockReset();
  aiApi.generateNoticeBody.mockImplementation(async () => AI_ANSWER);
  grievanceContact = { name: 'Priya Sharma', email: 'dpo@reddington.in', phone: '' };
  consentApi.listPurposes.mockResolvedValue(APP_PURPOSES);
  noticesApi.listNotices.mockResolvedValue({ data: [] });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
});

async function settle() {
  await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
}

async function render(props = {}) {
  await act(async () => {
    root.render(
      <NoticeCreateDialog open applicationId="app-electronics" onClose={() => {}} onCreated={() => {}} {...props} />
    );
  });
  await settle();
  await settle();
}

// The Purpose choice (OptionSelect on the shadcn Select; a native <select> in jsdom).
const purposeSelect = () => document.querySelector('[data-testid="purpose-select"]');
const titleInput = () => document.querySelector('input[aria-label="Title"]');
const bodyInput = () => document.querySelector('textarea');
// A body to save with, where a test is not about the body.
const SAMPLE_BODY = 'Privacy notice — we collect your Username to sign you in. Withdraw any time. Grievance: dpo@reddington.in. Complain to the Data Protection Board of India.';
const templateButton = () => [...document.querySelectorAll('button')]
  .find((b) => /standard template|Regenerate from purpose/.test(b.textContent));

async function choose(value) {
  const select = purposeSelect();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await settle();
}

// React tracks controlled values, so set through the native setter.
async function typeInto(el, value) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle();
}

describe('New notice dialog', () => {
  it('T-GEN-39 picking a purpose names the notice after it; the body stays empty for Generate with AI', async () => {
    await render();
    expect(bodyInput().value).toBe('');

    await choose('profile_management');
    expect(titleInput().value).toBe('Profile management notice');
    expect(bodyInput().value).toBe('');
    expect(bodyInput().placeholder).toMatch(/Generate with AI/);

    // The screenshot bug: picking a second purpose left the first one's title.
    await choose('user_authentication');
    expect(titleInput().value).toBe('User authentication notice');
    expect(bodyInput().value).toBe('');
  });

  it('keeps a title or body the user typed when the purpose changes', async () => {
    await render();
    await choose('profile_management');
    await typeInto(titleInput(), 'My own title');
    await typeInto(bodyInput(), 'My own body text');

    await choose('user_authentication');
    expect(titleInput().value).toBe('My own title');
    expect(bodyInput().value).toBe('My own body text');
  });

  // The notice body is written by the AI (2026-11-16): the button that
  // refilled it from the fixed template is gone.
  it('T-GEN-31 has no "Use standard template" button — Generate with AI writes the body', async () => {
    await render();
    await choose('user_authentication');
    expect(templateButton()).toBeUndefined();
    expect([...document.querySelectorAll('button')].some((b) => /Generate with AI/.test(b.textContent))).toBe(true);
  });

  it('opened from a gap: uses the graph’s own purpose, with the body left for the AI', async () => {
    // The graph knows the purpose; the application has no record for it yet.
    consentApi.listPurposes.mockResolvedValue([]);
    const seedPurpose = {
      key: 'user_authentication', title: 'User authentication',
      pii: ['EmailAddress', 'Password'], retention_text: '12 months (security log)',
      activity: 'Verifies credentials on login.'
    };
    await render({ purposeKey: 'user_authentication', seedPurpose });
    expect(titleInput().value).toBe('User authentication notice');
    expect(bodyInput().value).toBe('');
    expect(purposeSelect().selectedOptions[0].textContent).toBe('User authentication (from the graph)');
  });

  it('separates purposes that already have a notice from ones you can create a notice for', async () => {
    // Electronics market today: KYC has a purpose record and a notice; the old
    // CustomerAccountRegistration notice exists under a CamelCase key.
    consentApi.listPurposes.mockResolvedValue([
      { id: 'p1', key: 'kyc_verification', title: 'KYC verification',
        pii_types: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years (RBI)' },
      { id: 'p3', key: 'customer_account_registration', title: 'Customer account registration',
        pii_types: ['Name', 'EmailAddress'], retention_text: 'Until you close your account' },
      APP_PURPOSES[0]
    ]);
    noticesApi.listNotices.mockResolvedValue({ data: [
      { id: 'n1', code: 'NTC-001', purpose_key: 'CustomerAccountRegistration' },
      { id: 'n2', code: 'NTC-002', purpose_key: 'kyc_verification' }
    ] });
    await render();

    const groups = [...purposeSelect().querySelectorAll('optgroup')];
    expect(groups.map((g) => g.label)).toEqual(['Can create a notice', 'Already has a notice']);
    const [canCreate, taken] = groups.map((g) => [...g.querySelectorAll('option')]);

    // Already has a notice: greyed out, with the notice number.
    expect(taken.map((o) => o.value).sort()).toEqual(['customer_account_registration', 'kyc_verification']);
    expect(taken.every((o) => o.disabled)).toBe(true);
    expect(taken.find((o) => o.value === 'kyc_verification').textContent).toBe('KYC verificationNTC-002');

    // Can create a notice: selectable, and the CamelCase notice is NOT offered again.
    expect(canCreate.map((o) => o.value)).toContain('user_authentication');
    expect(canCreate.map((o) => o.value)).not.toContain('customer_account_registration');
    expect(canCreate.every((o) => !o.disabled)).toBe(true);
    expect(canCreate[canCreate.length - 1].value).toBe('__new__');

    // Nothing lost: the application's 3 purposes, plus "+ New purpose…" —
    // and nothing from a static catalogue (2026-11-13).
    expect(canCreate.length + taken.length).toBe(4);
  });

  it('an existing purpose with no notice yet can be picked and the form submitted', async () => {
    consentApi.listPurposes.mockResolvedValue([{
      id: 'p2', key: 'newsletter_signup', title: 'Newsletter signup',
      pii_types: ['EmailAddress'], retention_text: 'Until you unsubscribe'
    }]);
    // What "Create notice for this purpose" does for a purpose with no notice.
    await render({ purposeKey: 'newsletter_signup' });
    expect(purposeSelect().value).toBe('newsletter_signup');
    // The purpose counts as filled in for the form's "required" check.
    expect(purposeSelect().required).toBe(true);
    expect(purposeSelect().checkValidity()).toBe(true);
    expect(titleInput().value).toBe('Newsletter signup notice');
  });
});

// The dialog as asked for on 2026-09-22: languages and Translate left of the
// title, a tab per language, and Request approval instead of Create/Publish.
describe('New notice dialog — languages and approval', () => {
  const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  // The body's language is one chip that opens the list — the same picker the
  // consent preview uses, so 22 languages take no more room than one.
  const bodyLanguage = () => [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Body language');
  const languageOptions = () => [...document.querySelectorAll('[role="option"]')];
  async function openLanguages() {
    if (bodyLanguage()?.getAttribute('aria-expanded') !== 'true') await click(bodyLanguage());
  }
  const tabs = async () => {
    if (!bodyLanguage()) return [];
    await openLanguages();
    const list = languageOptions().map((o) => o.textContent.replace('✓', '').trim());
    await click(bodyLanguage());               // close it again
    return list;
  };
  async function showLanguage(value) {
    await openLanguages();
    await click(languageOptions().find((o) => o.textContent.includes(LANGUAGE_NAMES[value])));
  }
  const LANGUAGE_NAMES = { en: 'English', hi: 'Hindi', ta: 'Tamil' };
  async function click(el) { await act(async () => { el.click(); }); await settle(); await settle(); }
  async function tick(native) {
    const picker = [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Languages:'));
    if (picker.getAttribute('aria-expanded') !== 'true') await click(picker);
    const box = [...document.querySelectorAll('label')].find((l) => l.textContent.includes(native)).querySelector('input');
    await click(box);
  }

  it('has the Languages dropdown and Translate left of the title, and no publish shortcut', async () => {
    await render();
    const row = titleInput().closest('[data-title-field]').parentElement;
    const inRow = [...row.children].map((el) => el.textContent.trim() || el.querySelector('input')?.tagName);
    expect(inRow[0]).toMatch(/^Languages: English only/);
    expect(inRow[1]).toBe('Translate');
    expect(inRow[2]).toBe('INPUT');
    // The same dropdown as the consent screen: not inside a .field, whose
    // input and label styles would restyle its tick boxes.
    expect(row.firstElementChild.closest('[data-title-field]')).toBeNull();
    // English alone: no language tabs above the body.
    expect(bodyLanguage()).toBeUndefined();
    expect(document.querySelectorAll('.filter-chip')).toHaveLength(0);
    expect(document.body.textContent).not.toContain('Not in this application yet');
    expect(button('Translate').disabled).toBe(true);           // nothing ticked yet
    expect(document.body.textContent).not.toContain('Publish immediately');
    expect(button('Create notice')).toBeUndefined();
    expect(button('Request approval')).toBeDefined();
    expect(button('Save draft')).toBeDefined();
  });

  it('Translate saves a draft, fills every ticked language, and shows each in its own tab', async () => {
    vi.clearAllMocks();
    await render();
    await choose('user_authentication');
    await typeInto(bodyInput(), SAMPLE_BODY);
    await tick('தமிழ்');
    await tick('हिन्दी');
    expect(await tabs()).toEqual(['EnglishEnglish', 'हिन्दी · emptyHindi', 'தமிழ் · emptyTamil']);

    await click(button('Translate'));
    expect(noticesApi.createNotice).toHaveBeenCalledTimes(1);
    expect(noticesApi.createNotice.mock.calls[0][0].translation_languages).toEqual(['en', 'hi', 'ta']);
    expect(noticesApi.translateNotice).toHaveBeenCalledWith('n1');
    expect(await tabs()).toEqual(['EnglishEnglish', 'हिन्दीHindi', 'தமிழ்Tamil']);

    await showLanguage('ta');
    expect(bodyInput().value).toBe(`[ta] ${noticesApi.createNotice.mock.calls[0][0].body_by_language.en}`);

    // The purpose is fixed now: the notice was saved for it.
    expect(purposeSelect().disabled).toBe(true);
  });

  it('Request approval saves the notice and sends it for approval — it is not published', async () => {
    vi.clearAllMocks();
    const onCreated = vi.fn();
    await render({ onCreated });
    await choose('user_authentication');
    await typeInto(bodyInput(), SAMPLE_BODY);
    await act(async () => {
      document.getElementById('notice-create-form').requestSubmit();
    });
    await settle(); await settle();
    expect(noticesApi.createNotice).toHaveBeenCalledTimes(1);
    expect(noticesApi.requestNoticeApproval).toHaveBeenCalledWith('n1');
    expect(noticesApi.publishNotice).not.toHaveBeenCalled();
    expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ approval: { status: 'pending' } }));
  });

  it('after Translate, Request approval updates the same notice instead of creating a second one', async () => {
    vi.clearAllMocks();
    await render();
    await choose('user_authentication');
    await typeInto(bodyInput(), SAMPLE_BODY);
    await tick('தமிழ்');
    await click(button('Translate'));
    await act(async () => { document.getElementById('notice-create-form').requestSubmit(); });
    await settle(); await settle();
    expect(noticesApi.createNotice).toHaveBeenCalledTimes(1);
    expect(noticesApi.patchNotice).toHaveBeenCalledWith('n1', expect.objectContaining({
      translation_languages: ['en', 'ta'],
      body_by_language: expect.objectContaining({ ta: expect.stringMatching(/^\[ta\] /) })
    }));
    expect(noticesApi.requestNoticeApproval).toHaveBeenCalledWith('n1');
  });
});

// Option A: an OrgAdmin or DPO saves the notice; an App Admin sends it for approval.
describe('New notice dialog — as an approver', () => {
  for (const approver of ['OrgAdmin', 'DPO']) {
    it(`${approver}: only Save draft, and the form saves instead of asking`, async () => {
      vi.clearAllMocks();
      roles = [approver];
      await render();
      const footer = [...document.querySelectorAll('button')].map((b) => b.textContent.trim());
      expect(footer).not.toContain('Request approval');
      expect(footer).toContain('Save draft');

      await choose('user_authentication');
    await typeInto(bodyInput(), SAMPLE_BODY);
      await act(async () => { document.getElementById('notice-create-form').requestSubmit(); });
      await settle(); await settle();
      expect(noticesApi.createNotice).toHaveBeenCalledTimes(1);
      expect(noticesApi.requestNoticeApproval).not.toHaveBeenCalled();
    });
  }
});

describe('New notice dialog — All languages', () => {
  it('one tick offers all 22 languages, and Translate fills every one in', async () => {
    vi.clearAllMocks();
    await render();
    await choose('user_authentication');
    await typeInto(bodyInput(), SAMPLE_BODY);
    await act(async () => { [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Languages:')).click(); });
    await settle();
    const all = [...document.querySelectorAll('label')].find((l) => l.textContent.includes('All languages')).querySelector('input');
    await act(async () => { all.click(); });
    await settle();

    await act(async () => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Translate').click(); });
    await settle(); await settle();
    expect(noticesApi.createNotice.mock.calls[0][0].translation_languages).toHaveLength(23);
    expect(noticesApi.translateNotice).toHaveBeenCalledWith('n1');
    // Every one of the 22 is in the Body language list, filled in.
    const bodyPicker = [...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Body language');
    await act(async () => { bodyPicker.click(); });
    await settle();
    const listed = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);
    expect(listed).toHaveLength(23);
    expect(listed.some((option) => option.includes('empty'))).toBe(false);
  });
});

// The DPO / Grievance Officer saved in Settings → Organization: without one no
// notice can be saved (the AI writer fills it into the text, server-side).
describe('New notice dialog — the Grievance Officer', () => {
  // 2026-11-13: without the contact a notice cannot be created at all; the
  // dialog says so, shows where to add it, and its buttons wait.
  it('T-NTC-21 with no Grievance Officer email or phone, nothing can be saved, and it says where to add one', async () => {
    grievanceContact = { name: 'Priya Sharma', email: '', phone: '' };   // a name alone is not enough
    roles = ['AppAdmin'];
    await render();
    await choose('user_authentication');
    const dialogText = document.body.textContent;
    expect(dialogText).toContain('Add the DPO / Grievance Officer first');
    expect(dialogText).toContain('A notice must say how people can reach your DPO / Grievance Officer.');
    const footerButtons = [...document.querySelectorAll('button')].filter((b) => ['Save draft', 'Request approval'].includes(b.textContent.trim()));
    expect(footerButtons.length).toBeGreaterThan(0);
    for (const b of footerButtons) {
      expect(b.disabled).toBe(true);
      expect(b.title).toBe('Add the DPO / Grievance Officer in Settings → Organization first');
    }
    const open = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Open Settings → Organization');
    await act(async () => { open.click(); });
    expect(navigate).toHaveBeenCalledWith('/settings/organization');
  });

  it('T-NTC-22 with an email or phone saved, the notice can be saved as before', async () => {
    grievanceContact = { name: '', email: '', phone: '+91 98765 43210' };
    await render();
    await choose('user_authentication');
    expect(document.body.textContent).not.toContain('Add the DPO / Grievance Officer first');
    const save = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Save draft');
    expect(save.disabled).toBe(false);
  });

  // --- Generate with AI (2026-11-16) -----------------------------------------
  const aiButton = () => [...document.querySelectorAll('button')]
    .find((b) => /Generate with AI|Generating/.test(b.textContent));
  async function clickAi() {
    await act(async () => { aiButton().click(); });
    await settle();
    await settle();
  }

  it('T-AI-20 a "Generate with AI" button next to the body, off until a purpose is picked', async () => {
    await render();
    expect(aiButton()).toBeTruthy();
    expect(aiButton().disabled).toBe(true);
    expect(aiButton().title).toBe('Pick a purpose first');
    await choose('user_authentication');
    expect(aiButton().disabled).toBe(false);
  });

  it('T-AI-21 it fills the English body with the AI text and says what it cost — nothing is saved', async () => {
    noticesApi.createNotice.mockClear();
    noticesApi.patchNotice.mockClear();
    await render();
    await choose('user_authentication');
    await clickAi();
    expect(aiApi.generateNoticeBody).toHaveBeenCalledWith({ application_id: 'app-electronics', purpose_key: 'user_authentication' });
    expect(bodyInput().value).toBe(AI_ANSWER.body);
    const note = document.querySelector('[data-testid="ai-note"]').textContent;
    expect(note).toContain('Written by AI.');
    // The model name and the cost stay out of the dialog — they are in Settings → AI usage.
    expect(note).not.toContain('kimi-k3');
    expect(note).not.toContain('₹');
    expect(note).toContain('Read it before');
    expect(noticesApi.createNotice).not.toHaveBeenCalled();
    expect(noticesApi.patchNotice).not.toHaveBeenCalled();
    // An empty body: nothing to replace, so no question.
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('T-AI-22 asks before replacing text the user typed; "Cancel" keeps it and costs nothing', async () => {
    await render();
    await choose('user_authentication');
    await typeInto(bodyInput(), 'My own words');
    await clickAi();
    // The app's pop-up asks — not the browser's.
    const popup = document.querySelector('[role="alertdialog"]');
    expect(popup.textContent).toContain('Replace your text?');
    await act(async () => { document.querySelector('[data-testid="alert-cancel"]').click(); });
    await settle();
    expect(aiApi.generateNoticeBody).not.toHaveBeenCalled();
    expect(bodyInput().value).toBe('My own words');

    await clickAi();
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle(); await settle();
    expect(bodyInput().value).toBe(AI_ANSWER.body);
  });

  it('T-AI-23 off when the AI writer is not set up, or no DPO contact is saved — and says why', async () => {
    aiAvailable = false;
    await render();
    await choose('user_authentication');
    expect(aiButton().disabled).toBe(true);
    expect(aiButton().title).toBe('The AI writer is not set up — add the Amazon Bedrock settings to the server’s .env');

    act(() => root.unmount());
    root = createRoot(container);
    aiAvailable = true;
    grievanceContact = { name: '', email: '', phone: '' };
    await render();
    await choose('user_authentication');
    expect(aiButton().disabled).toBe(true);
    expect(aiButton().title).toBe('Add the DPO / Grievance Officer in Settings → Organization first');
  });

  it('T-AI-24 when the AI fails, its reason is shown and the body is left as it was', async () => {
    aiApi.generateNoticeBody.mockRejectedValue({ response: { data: { error: { message: 'Kimi could not write the notice — Kimi answered 500' } } } });
    await render();
    await choose('user_authentication');
    const before = bodyInput().value;
    await clickAi();
    expect(document.body.textContent).toContain('Kimi could not write the notice — Kimi answered 500');
    expect(bodyInput().value).toBe(before);
    expect(aiButton().disabled).toBe(false);
  });

  it('T-AI-25 checks the AI text still misses are listed under it', async () => {
    aiApi.generateNoticeBody.mockResolvedValue({
      ...AI_ANSWER, attempts: 2,
      failing_checks: [{ id: 'N4', label: 'Explains how to withdraw consent', why: 'Nothing says how to withdraw consent.' }]
    });
    await render();
    await choose('user_authentication');
    await clickAi();
    const note = document.querySelector('[data-testid="ai-note"]').textContent;
    expect(note).toContain('Still to fix: N4 Explains how to withdraw consent');
  });

  it('T-AI-26 a new purpose (no saved record yet) is described in the request', async () => {
    await render();
    await choose('__new__');
    const [keyInput, purposeTitleInput] = [...document.querySelectorAll('input')].filter((i) => ['marketing_emails', 'Marketing emails'].includes(i.placeholder));
    await typeInto(keyInput, 'order_delivery');
    await typeInto(purposeTitleInput, 'Order delivery');
    await clickAi();
    expect(aiApi.generateNoticeBody).toHaveBeenCalledWith({
      application_id: 'app-electronics', purpose_key: 'order_delivery',
      purpose: { title: 'Order delivery', pii_types: [], retention_text: '' }
    });
  });

  // 2026-11-16: the picked purpose's data items, and a hand pointing at
  // Generate with AI while the body is still empty.
  const summary = () => document.querySelector('[data-testid="purpose-summary"]');
  const hint = () => document.querySelector('[data-testid="ai-hint"]');

  it('T-GEN-40 a picked purpose shows its data items as chips, with how long they are kept', async () => {
    await render();
    expect(summary()).toBeNull();
    await choose('user_authentication');
    const chips = [...summary().querySelectorAll('li[title]')].map((chip) => chip.title);
    expect(chips).toEqual(['Username', 'PasswordHash', 'LastLoginTime', 'LoginIPHistory']);
    expect(summary().textContent).toContain('4 data items');
    expect(summary().textContent).toContain('Until account closure + 90 days');

    await choose('profile_management');
    expect([...summary().querySelectorAll('li[title]')].map((chip) => chip.title)).toEqual(['Name', 'DateOfBirth', 'Gender', 'Photograph']);
  });

  it('T-GEN-41 while the body is empty, a hand points at Generate with AI; it goes once there is text', async () => {
    await render();
    expect(hint()).toBeNull();                       // no purpose yet
    await choose('user_authentication');
    // An arrow icon (no emoji as an icon, docs/DESIGN.md §12) and its spoken words.
    expect(hint().querySelector('svg')).not.toBeNull();
    expect(hint().textContent).toContain('Start here');
    expect(aiButton().dataset.variant).toBe('default');

    await typeInto(bodyInput(), 'My own words');
    expect(hint()).toBeNull();
    expect(aiButton().dataset.variant).not.toBe('default');
  });

  it('T-GEN-42 no hand when the AI cannot be used', async () => {
    aiAvailable = false;
    await render();
    await choose('user_authentication');
    expect(hint()).toBeNull();
  });

  it('T-AI-27 picking another purpose afterwards clears the AI text (it was written for the first one)', async () => {
    await render();
    await choose('user_authentication');
    await clickAi();
    expect(bodyInput().value).toBe(AI_ANSWER.body);
    await choose('profile_management');
    expect(bodyInput().value).toBe('');
    expect(document.querySelector('[data-testid="ai-note"]')).toBeNull();
  });
});

// N7 (2026-12-10): the dialog used to open with an empty Application box and
// Generate with AI greyed out until its three requests came back, although
// the Notices page already knew the answers. It now shows what the page knows
// at once. It still asks on every open (behaviour inventory INV-NOT-54), and
// the fresh answers replace what it showed.
describe('New notice dialog — opens with what the page already knows', () => {
  const aiButton = () => [...document.querySelectorAll('button')]
    .find((b) => /Generate with AI|Generating/.test(b.textContent));
  const applicationSelect = () => document.querySelector('[data-testid="application-select"]');

  // Holds the three on-open answers until the test lets them go.
  function holdOnOpenAnswers() {
    const waiting = [];
    const later = (answer) => () => new Promise((resolve) => { waiting.push(() => resolve(answer())); });
    appsApi.listApplications.mockImplementationOnce(later(() => ({ data: [{ id: 'app-electronics', name: 'Electronics market' }] })));
    settingsApi.getOrganization.mockImplementationOnce(later(() => ({ grievance_contact: grievanceContact })));
    aiApi.getAiStatus.mockImplementationOnce(later(() => ({ available: aiAvailable, model: 'kimi-k3' })));
    return async () => {
      await act(async () => { for (const release of waiting) release(); });
      await settle();
    };
  }

  const KNOWN = {
    knownApps: [{ id: 'app-electronics', name: 'Electronics market' }],
    knownGrievance: { name: 'Priya Sharma', email: 'dpo@reddington.in', phone: '' },
    knownAiAvailable: true
  };

  it('T-PERF-24 shows the application, the DPO check and Generate with AI at once, and still asks the server on open', async () => {
    appsApi.listApplications.mockClear();
    settingsApi.getOrganization.mockClear();
    aiApi.getAiStatus.mockClear();
    const release = holdOnOpenAnswers();
    await render(KNOWN);

    // Nothing has answered yet, and the dialog is ready to use.
    const options = [...applicationSelect().querySelectorAll('option')].map((option) => option.textContent);
    expect(options).toContain('Electronics market');
    expect(applicationSelect().value).toBe('app-electronics');
    await choose('user_authentication');
    expect(aiButton().disabled).toBe(false);
    expect(document.body.textContent).not.toContain('Add the DPO / Grievance Officer first');

    // The three requests of INV-NOT-54 were still sent on open.
    expect(appsApi.listApplications).toHaveBeenCalledTimes(1);
    expect(settingsApi.getOrganization).toHaveBeenCalledTimes(1);
    expect(aiApi.getAiStatus).toHaveBeenCalledTimes(1);
    await release();
  });

  it('T-PERF-24b the fresh answers replace what the page knew', async () => {
    // The page still thinks the AI is set up and the DPO is saved; the server now says otherwise.
    aiAvailable = false;
    grievanceContact = { name: '', email: '', phone: '' };
    const release = holdOnOpenAnswers();
    await render(KNOWN);
    await choose('user_authentication');
    expect(aiButton().disabled).toBe(false);

    await release();
    expect(aiButton().disabled).toBe(true);
    expect(document.body.textContent).toContain('Add the DPO / Grievance Officer first');
  });
});

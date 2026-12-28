// Consent manager — the list shows the application's real, saved screens (no
// demo screens), row summaries stay current, the Add purpose dropdown offers
// the whole catalogue grouped by notice, the lint is the server's eight rules,
// and an Organization Admin is told why "Request approval" is grey.
//
// Phase 4 (docs/SCREEN_SPECS.md §5): the screens are a table and a row opens
// the designer, whose five steps each show part of the editor. The tests open
// the screen and the step they need first (openScreen, goToStep); what they
// check is unchanged.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { CONSENT } from '../src/fixtures/consent.js';
import { PII_WORDS } from '../src/lib/piiWords.js';
import { TooltipProvider } from '../src/components/primitives/tooltip.jsx';

let roles;
let savedScreens;
// The fake translator: answers per language like the server does. Tests can
// hold the answers (to see the page mid-translation) or make a language fail.
let translator;

function fakeTranslation(language) {
  return {
    translated: [language],
    failures: [],
    translations: { [language]: { status: 'approved', approved_by: 'machine' } },
    purpose_blocks: {
      en: savedScreens[0].purpose_blocks.en,
      [language]: [
        { purpose_key: 'kyc_verification', title: `[${language}] KYC verification`, activity: '', retention_text: '' },
        { purpose_key: 'profile_management', title: `[${language}] Profile management`, activity: '', retention_text: '' }
      ]
    },
    name: [{ en: 'Sign Up' }, { [language]: `[${language}] Sign Up` }],
    design: { strings: { [language]: { agree: `[${language}] I agree to the selected purposes` } } }
  };
}

function fakeAnswer(language) {
  if (translator.fail.has(language)) {
    return { translated: [], failures: [{ language, message: 'Sarvam answered 500' }], translations: {}, purpose_blocks: {}, name: [], design: {} };
  }
  return fakeTranslation(language);
}

// The app-wide application list (AppShell loads it once). Not loaded unless a
// test says so, so the page fetches its own.
let sharedApps = { loaded: false, appList: [] };
// The application chosen in the sidebar (B-6 switches it).
let currentApp = 'app-e';
// Like the real store, the signed-in user is the same object until it
// changes (here: until a test changes `roles`). A new object on every render
// would make the designer redo, on every key, the work that depends on it.
let signedIn = { roles: '', user: null };
function signedInUser() {
  const key = roles.join(',');
  if (signedIn.roles !== key || !signedIn.user) signedIn = { roles: key, user: { roles: roles.map((role) => ({ role })) } };
  return signedIn.user;
}
const ORGANIZATION = { name: 'Reddington-Demo' };
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({
    session: { currentAppId: currentApp, ...sharedApps },
    auth: { user: signedInUser(), organization: ORGANIZATION }
  })
}));
const navigate = vi.fn();
// A real memory router (the designer keeps ?screen= and ?step= in the URL and
// guards unsaved edits with useBlocker); only useNavigate is watched.
vi.mock('react-router-dom', async (importOriginal) => ({ ...(await importOriginal()), useNavigate: () => navigate }));
vi.mock('../src/components/primitives/sonner.jsx', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }), Toaster: () => null }));
// Radix menus and popovers stall in jsdom (docs/ARCHITECTURE.md §13a).
vi.mock('../src/components/primitives/dropdown-menu.jsx', () => import('./support/simpleDropdownMenu.jsx'));
vi.mock('../src/components/primitives/popover.jsx', () => import('./support/simplePopover.jsx'));
// The page chrome still comes from /ui/consent — including its three demo
// screens, which must NOT be listed.
vi.mock('../src/api/ui.api.js', () => ({ getPage: vi.fn(async () => structuredClone(CONSENT)) }));
vi.mock('../src/api/applications.api.js', () => ({
  listApplications: vi.fn(async () => ({ data: [{ id: 'app-e', name: 'Electronics market' }] }))
}));
// Electronics market today: three purposes, two of which have a notice.
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => [
    { id: 'p1', key: 'kyc_verification', title: 'KYC verification', pii_types: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years (RBI)', status: 'active' },
    { id: 'p2', key: 'profile_management', title: 'Profile management', pii_types: ['Name'], retention_text: 'Until closure', status: 'active' },
    { id: 'p3', key: 'payment_processing', title: 'Payment processing', pii_types: ['PaymentCardInfo'], retention_text: '7 years', status: 'active' }
  ]),
  listScreens: vi.fn(async (params) => structuredClone(savedScreens)
    .filter((screen) => !params?.application_id || screen.application_id === params.application_id)),
  createScreen: vi.fn(async () => ({ id: 'srv-new', display_id: 'SCR-002', status: 'draft', approval: { status: 'none' } })),
  patchScreen: vi.fn(async () => ({ id: 'srv-1', display_id: 'SCR-001', status: 'draft', approval: { status: 'none' } })),
  requestApproval: vi.fn(async () => ({ status: 'pending_approval', approval: { status: 'pending' } })),
  approveScreen: vi.fn(async () => ({ status: 'approved', approval: { status: 'approved' } })),
  archiveScreen: vi.fn(async (id) => ({ id, status: 'archived' })),
  publishScreen: vi.fn(async () => ({ status: 'published', approval: { status: 'none' }, version: 1 })),
  approveAndPublishScreen: vi.fn(async () => ({
    status: 'published', version: 1,
    approval: { status: 'approved', self_approved: true, approved_by_name: 'Ananya Sen', approved_at: '2026-11-12T10:00:00Z' }
  })),
  // §3.11 — the server translates and marks each language ready; the design
  // comes back with the widget's own words in that language too. The page asks
  // for one language per request (2026-11-11).
  translateScreen: vi.fn((id, languages = []) => {
    const language = languages[0];
    if (!translator.hold) return Promise.resolve(fakeAnswer(language));
    return new Promise((resolve) => {
      translator.pending.push({ language, finish: () => resolve(fakeAnswer(language)) });
    });
  })
}));
// Settings → Organization: the DPO / Grievance Officer (lint C15, S.6(3)).
vi.mock('../src/api/settings.api.js', () => ({
  getOrganization: vi.fn(async () => ({ grievance_contact: { name: 'Priya', email: 'dpo@reddington.in', phone: '' } }))
}));
// The application's policy documents (2026-12-22): none switched on.
vi.mock('../src/api/policies.api.js', () => ({ listPolicies: vi.fn(async () => []) }));
vi.mock('../src/api/notices.api.js', () => ({
  listNotices: vi.fn(async () => ({ data: [
    { id: 'n-kyc', code: 'NTC-002', purpose_key: 'kyc_verification', version: 3, title: 'KYC notice', body_by_language: { en: 'We collect your Aadhaar to verify you.' } },
    { id: 'n-pm', code: 'NTC-003', purpose_key: 'profile_management', version: 1, title: 'Profile notice', body_by_language: { en: 'We keep your profile details.' } }
  ] }))
}));

// The real screen checks, watched: T-PERF-14 and T-PERF-15 count how often they run.
vi.mock('../src/lib/screenLint.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, lintScreen: vi.fn(real.lintScreen) };
});
// The real "What changes" list, watched: T-PERF-23 counts how often it is worked out.
vi.mock('../src/features/consent/designer/steps/versionChanges.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, versionChanges: vi.fn(real.versionChanges) };
});
// The real preview builder, watched: T-PERF-10 counts how often it runs.
vi.mock('../src/features/consent/sdkPreviewScreen.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, sdkPreviewScreen: vi.fn(real.sdkPreviewScreen) };
});

const { ConsentManagerPage } = await import('../src/features/consent/ConsentManagerPage.jsx');
const consentApi = await import('../src/api/consent.api.js');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The designer tests open a screen and a step through the table; under a full
// parallel run a test can pass 5 s.
vi.setConfig({ testTimeout: 20_000 });

// Data-router navigations build a fetch Request with an AbortSignal. Under
// jsdom the AbortController is jsdom's while Request is Node's, and Node
// rejects the foreign signal (as in useUnsavedChangesGuard.test.jsx). These
// routes have no loaders, so the signal is never needed: drop it.
const NodeRequest = globalThis.Request;
class RequestWithoutSignal extends NodeRequest {
  constructor(input, init = {}) {
    const { signal, ...initWithoutSignal } = init;
    super(input, initWithoutSignal);
  }
}
vi.stubGlobal('Request', RequestWithoutSignal);
let container;
let root;

beforeEach(() => {
  vi.clearAllMocks(); // call counts only; the fake server behaviour stays
  roles = ['OrgAdmin'];
  translator = { hold: false, pending: [], fail: new Set() };
  // "Sign Up", saved earlier with two purposes.
  savedScreens = [{
    id: 'srv-1', application_id: 'app-e', display_id: 'SCR-001', name: [{ en: 'Sign Up' }],
    widget_type: 'banner', branding: { accent_hex: '#e05a00' }, languages: { en: true, hi: false, bn: true },
    status: 'draft', version: 0, approval: { status: 'none' }, updated_on: '2026-09-18T10:00:00Z',
    purpose_blocks: { en: [
      { purpose_key: 'kyc_verification', title: 'KYC verification', activity: 'Verify who you are', items: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years (RBI)', notice_id: 'n-kyc', notice_version: 3 },
      { purpose_key: 'profile_management', title: 'Profile management', activity: 'Keep your profile', items: ['Name'], retention_text: 'Until closure', notice_id: 'n-pm', notice_version: 1 }
    ] }
  }];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  window.localStorage.clear();
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  currentApp = 'app-e';
  sharedApps = { loaded: false, appList: [] };
});

async function settle() {
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  }
}
const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(text));
const click = async (el) => { await act(async () => { el.click(); }); await settle(); };
// The screens table's rows (one per screen; a group is one row).
const rows = () => [...document.querySelectorAll('tbody tr[data-row-id]')];
// The language dropdown's tick box for one language, and the preview's chips.
const languageBox = (native) => [...document.querySelectorAll('label')]
  .find((l) => l.textContent.includes(native))?.querySelector('input');
const previewChip = (native) => [...document.querySelectorAll('.filter-chip')]
  .find((b) => b.textContent.trim() === native);
// The "add a purpose" list (designer/PurposePicker.jsx): its trigger.
const addSelect = () => document.querySelector('[data-testid="add-purpose-select"]');
const text = () => document.body.textContent;
// The live preview is drawn by the SDK itself (2026-11-12), inside the
// widget's own shadow root: read it there.
const preview = () => document.querySelector('[data-sdk-preview]')?.firstElementChild?.shadowRoot;
const previewText = () => preview()?.textContent || '';
const inPreview = (label) => [...preview().querySelectorAll('button')].find((b) => b.textContent.trim() === label);
// The one next-step button for this person (NextStep, in the action bar).
const stepAction = () => document.querySelector('[data-next-step-action]');
// Every first-visit screen is a banner (2026-12-22): its purposes, switches and
// notices are in its full view, the preview's "Manage preferences" state.
async function showFullPreview() {
  const state = [...document.querySelectorAll('[data-testid="preview-states"] button')]
    .find((b) => b.textContent.trim() === 'Manage preferences');
  await click(state);
}

async function renderPage(path = '/consent') {
  const router = createMemoryRouter([
    { path: '/consent', element: <TooltipProvider><ConsentManagerPage /></TooltipProvider> },
    { path: '*', element: <div data-testid="elsewhere" /> }
  ], { initialEntries: [path] });
  await act(async () => { root.render(<RouterProvider router={router} />); });
  await settle();
}

// Opens a screen in the designer from the table: the first row, or the row
// whose text includes `name`.
async function openScreen(name) {
  const row = name ? rows().find((r) => r.textContent.includes(name)) : rows()[0];
  await click(row);
}

// Goes to a designer step by its label in the step rail.
async function goToStep(label) {
  const stepButton = [...document.querySelectorAll('nav[aria-label="Designer steps"] button')]
    .find((b) => b.textContent.includes(label));
  await click(stepButton);
}

async function backToList() {
  await click(document.querySelector('[aria-label="Back to consent screens"]'));
}

// "New consent screen" → "Blank screen": a new screen, open in the designer.
async function newScreen() {
  await click(button('New consent screen'));
  await click([...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.trim() === 'Blank screen'));
}

// The first screen, open on the Notice & languages step (Languages, Translate).
async function renderAtLanguages() {
  await renderPage();
  await openScreen();
  await goToStep('Notice & languages');
}

// Ticks or unticks languages in the Notice & languages step's dropdown.
async function tickLanguages(...natives) {
  if (!languageBox(natives[0])) await click(button('Languages:'));
  for (const native of natives) {
    // eslint-disable-next-line no-await-in-loop
    await click(languageBox(native));
  }
}

// Found by the end-to-end lint check (2026-11-13): the editor and the server
// must agree on C7 (a purpose needs a PUBLISHED notice).
describe('C7 — the editor and the server agree', () => {
  it('T-LINT-22 a screen saved before its notice was published: the notice is bound, and saved before Request approval', async () => {
    roles = ['AppAdmin'];
    savedScreens[0].purpose_blocks.en[0].notice_id = null;       // KYC saved with no notice
    savedScreens[0].purpose_blocks.en[0].notice_version = null;
    savedScreens[0].languages = { en: true };
    await renderPage();
    await openScreen();
    // The published KYC notice is bound — and the page knows the server does not have it yet.
    await click(button('Request approval'));
    expect(consentApi.patchScreen).toHaveBeenCalledTimes(1);
    const sent = consentApi.patchScreen.mock.calls[0][1];
    expect(sent.purpose_blocks.en[0]).toMatchObject({ purpose_key: 'kyc_verification', notice_id: 'n-kyc', notice_version: 3 });
    expect(consentApi.patchScreen.mock.invocationCallOrder[0]).toBeLessThan(consentApi.requestApproval.mock.invocationCallOrder[0]);
  });

  it('T-LINT-23 a notice still in draft is not enough: C7 fails in the editor, as on the server', async () => {
    roles = ['AppAdmin'];
    const noticesApi = await import('../src/api/notices.api.js');
    noticesApi.listNotices.mockResolvedValueOnce({ data: [
      { id: 'n-kyc', code: 'NTC-002', purpose_key: 'kyc_verification', version: 0, title: 'KYC notice', body_by_language: { en: 'Draft.' } },
      { id: 'n-pm', code: 'NTC-003', purpose_key: 'profile_management', version: 1, title: 'Profile notice', body_by_language: { en: 'We keep your profile details.' } }
    ] });
    savedScreens[0].languages = { en: true };
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    expect(text()).toContain('notice not published yet for: kyc_verification');
    expect(text()).toContain('must be fixed before it can be sent for approval or published.');
    expect(button('Request approval').disabled).toBe(true);
    expect(button('Request approval').title).toContain('C7');
  });
});

// Faster loading (2026-11-13): the page uses the application list the app
// already has, and asks for the screens in the same round as the purposes and
// notices instead of after them.
describe('Consent manager — loads in one round', () => {
  afterEach(() => { sharedApps = { loaded: false, appList: [] }; });

  it('T-PERF-02 uses the app-wide application list instead of asking again', async () => {
    sharedApps = { loaded: true, appList: [{ id: 'app-e', name: 'Electronics market' }] };
    const appsApi = await import('../src/api/applications.api.js');
    appsApi.listApplications.mockClear();
    await renderPage();
    expect(appsApi.listApplications).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Electronics market');
  });

  it('T-PERF-03 asks for the screens without waiting for the notices', async () => {
    const noticesApi = await import('../src/api/notices.api.js');
    let releaseNotices;
    noticesApi.listNotices.mockImplementationOnce(() => new Promise((resolve) => { releaseNotices = resolve; }));
    consentApi.listScreens.mockClear();
    await renderPage();
    // The notices have not answered yet, and the screens were already asked for.
    expect(consentApi.listScreens).toHaveBeenCalledTimes(1);
    await act(async () => { releaseNotices({ data: [] }); });
    await settle();
    expect(rows()).toHaveLength(1);
  });

  // Performance review (2026-12-08): the screens, purposes, notices and
  // organization used to be asked for only after /ui/consent had answered,
  // which cost one full round trip on every cold visit.
  it('T-PERF-09 asks for the screens, purposes, notices and organization while /ui/consent is still loading', async () => {
    // An application this file has not loaded yet, so no remembered copy of
    // /ui/consent can stand in for the answer.
    currentApp = 'app-cold';
    sharedApps = { loaded: true, appList: [{ id: 'app-cold', name: 'Cold start shop' }] };
    savedScreens = savedScreens.map((saved) => ({ ...saved, application_id: 'app-cold' }));
    const uiApi = await import('../src/api/ui.api.js');
    const noticesApi = await import('../src/api/notices.api.js');
    const settingsApi = await import('../src/api/settings.api.js');
    let releasePage;
    uiApi.getPage.mockImplementationOnce(() => new Promise((resolve) => { releasePage = resolve; }));

    await renderPage();
    // The page chrome has not answered, and its data was already asked for.
    expect(uiApi.getPage).toHaveBeenCalledTimes(1);
    expect(consentApi.listScreens).toHaveBeenCalledTimes(1);
    expect(consentApi.listPurposes).toHaveBeenCalledTimes(1);
    expect(noticesApi.listNotices).toHaveBeenCalledTimes(1);
    expect(settingsApi.getOrganization).toHaveBeenCalledTimes(1);
    expect(rows()).toHaveLength(0);

    await act(async () => { releasePage(structuredClone(CONSENT)); });
    await settle();
    // Nothing is asked for twice, and the saved screen is listed in the page's colours.
    expect(consentApi.listScreens).toHaveBeenCalledTimes(1);
    expect(consentApi.listPurposes).toHaveBeenCalledTimes(1);
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Sign Up');
  });

  // The live preview rebuilt the SDK's screen (with every notice text) on each
  // render of the designer, even when nothing it shows had changed.
  it('T-PERF-10 moving between designer steps does not rebuild the live preview; an edit does', async () => {
    const previewModule = await import('../src/features/consent/sdkPreviewScreen.js');
    await renderPage();
    await openScreen();
    expect(previewText()).toContain('KYC verification');
    const builtBefore = previewModule.sdkPreviewScreen.mock.calls.length;

    await goToStep('Branding');
    await goToStep('Notice & languages');
    expect(previewModule.sdkPreviewScreen.mock.calls.length).toBe(builtBefore);
    expect(previewText()).toContain('KYC verification');

    // Ticking a language is an edit: the preview follows it.
    await tickLanguages('हिन्दी');
    expect(previewModule.sdkPreviewScreen.mock.calls.length).toBeGreaterThan(builtBefore);
  });

  // The server's screen checks (lib/screenLint.js) ran on every render of the
  // designer — every key, every click — even when the screen had not changed.
  it('T-PERF-14 moving between designer steps does not run the screen checks again; an edit does', async () => {
    const lintModule = await import('../src/lib/screenLint.js');
    await renderPage();
    await openScreen();
    const checkedBefore = lintModule.lintScreen.mock.calls.length;
    expect(checkedBefore).toBeGreaterThan(0);

    await goToStep('Branding');
    await goToStep('Notice & languages');
    expect(lintModule.lintScreen.mock.calls.length).toBe(checkedBefore);

    await tickLanguages('हिन्दी');
    expect(lintModule.lintScreen.mock.calls.length).toBeGreaterThan(checkedBefore);
  });

  it('T-PERF-15 typing the screen name runs the checks at most once per key, on the latest text', async () => {
    const lintModule = await import('../src/lib/screenLint.js');
    await renderPage();
    await openScreen();
    const nameInput = () => document.getElementById('consent-screen-name');
    const typeName = async (value) => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(nameInput(), value);
        nameInput().dispatchEvent(new Event('input', { bubbles: true }));
      });
      await settle();
    };
    const checkedBefore = lintModule.lintScreen.mock.calls.length;

    await typeName('Sign Up 1');
    await typeName('Sign Up 12');
    await typeName('Sign Up 123');

    const runs = lintModule.lintScreen.mock.calls.length - checkedBefore;
    expect(runs).toBeGreaterThan(0);
    expect(runs).toBeLessThanOrEqual(3);
    // The last check saw what is in the box now.
    expect(lintModule.lintScreen.mock.calls.at(-1)[0].name).toEqual(expect.arrayContaining([{ en: 'Sign Up 123' }]));
    expect(nameInput().value).toBe('Sign Up 123');
  });
});

// The empty cases look like the other pages (2026-11-12): no application at
// all, as on Notice design; an application with no screens yet, an empty state.
describe('Consent manager — nothing to show yet', () => {
  it('T-REAL-19 no application yet: says so and offers to add one; no New screen button', async () => {
    const appsApi = await import('../src/api/applications.api.js');
    appsApi.listApplications.mockResolvedValueOnce({ data: [] });
    await renderPage();
    expect(text()).toContain('No application yet');
    expect(text()).toContain('Consent screens belong to an application');
    expect(button('New consent screen')).toBeUndefined();
    await click(button('Add an application'));
    expect(navigate).toHaveBeenCalledWith('/settings/applications');
  });

  it('T-REAL-20 an application with no screens yet: an empty state naming it, and New screen', async () => {
    savedScreens = [];
    await renderPage();
    expect(rows()).toHaveLength(0);
    expect(text()).toContain('No consent screens yet');
    expect(text()).toContain('Electronics market');
    expect(text()).not.toContain('for application yet');
    expect(button('New consent screen')).toBeDefined();
  });
});

describe('Consent manager', () => {
  it('lists the application’s saved screens — and none of the demo screens', async () => {
    await renderPage();
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Sign Up');
    expect(rows()[0].textContent).toContain('SCR-001');
    expect(text()).not.toContain('Signup & profile consent'); // a demo screen
    expect(text()).not.toContain('Analytics consent form');   // a demo screen
  });

  // The row (2026-11-18): the languages as codes — EN/BN/HI — the state as a
  // pill, the purposes and PII counted, each widget type with its screen id.
  const rowLanguages = () => rows()[0].querySelector('[data-row-languages]');

  it('row summary is worked out from the screen, and follows edits', async () => {
    await renderPage();
    expect(rowLanguages().textContent).toBe('EN/BN');
    expect(rows()[0].querySelector('[data-row-counts]').textContent).toBe('2 purposes · 3 PII');
    expect(rows()[0].querySelector('[data-row-state]').textContent).toBe('Draft');
    expect([...rows()[0].querySelectorAll('[data-row-type]')].map((c) => c.dataset.rowType)).toEqual(['Consent banner']);

    // Languages come from one dropdown of tick boxes — English plus any of the
    // 22 Eighth-Schedule languages (§3.11).
    await openScreen();
    await goToStep('Notice & languages');
    // Up to three codes; more than three shows three and "…", and the
    // tooltip names them all.
    await tickLanguages('हिन्दी');
    await backToList();
    expect(rowLanguages().textContent).toBe('EN/BN/HI');

    await openScreen();
    await goToStep('Notice & languages');
    await tickLanguages('தமிழ்');
    await backToList();
    expect(rowLanguages().textContent).toBe('EN/BN/HI/…');
    expect(rowLanguages().title).toBe('English, Bengali, Hindi, Tamil');

    // The dropdown button shows five, then "…".
    await openScreen();
    await goToStep('Notice & languages');
    expect(button('Languages:').textContent).toContain('EN, BN, HI, TA');
    await tickLanguages('অসমীয়া', 'ગુજરાતી');
    expect(button('Languages:').textContent).toContain('Languages: EN, AS, BN, GU, HI, … ▾');
    expect(button('Languages:').title).toBe('EN, AS, BN, GU, HI, TA');
  });

  // 2026-11-13: a purpose can be added only once its notice is published (a
  // screen cannot be published without one, check C7). The others are listed
  // greyed out, so it is clear why they cannot be picked.
  it('T-PUR-30 Add purpose: only purposes with a published notice can be added; the rest are greyed out', async () => {
    const noticesApi = await import('../src/api/notices.api.js');
    noticesApi.listNotices.mockResolvedValueOnce({ data: [
      { id: 'n-kyc', code: 'NTC-002', purpose_key: 'kyc_verification', version: 3, title: 'KYC notice', body_by_language: { en: 'We collect your Aadhaar to verify you.' } },
      { id: 'n-pm', code: 'NTC-003', purpose_key: 'profile_management', version: 1, title: 'Profile notice', body_by_language: { en: 'We keep your profile details.' } },
      // Written, never published.
      { id: 'n-pay', code: 'NTC-004', purpose_key: 'payment_processing', version: 0, title: 'Payment notice', body_by_language: { en: 'Draft.' } }
    ] });
    await renderPage();
    await openScreen();
    await goToStep('Purposes & data');
    // Opens the list, reads its groups, and closes it again.
    const groupsNow = () => {
      act(() => { addSelect().click(); });
      const groups = [...document.querySelectorAll('[role="listbox"] [role="group"]')].map((g) => ({
        label: g.getAttribute('aria-label'),
        values: [...g.querySelectorAll('[role="option"]')].map((o) => o.dataset.value),
        disabled: [...g.querySelectorAll('[role="option"]')].map((o) => o.getAttribute('aria-disabled') === 'true')
      }));
      act(() => { addSelect().click(); });
      return groups;
    };

    // Both purposes with a published notice are already on the screen: nothing
    // can be added, and the list says why.
    let groups = groupsNow();
    expect(groups.map((g) => g.label)).toEqual(['No published notice yet — publish its notice in Notice design first']);
    expect(groups[0].values).toContain('payment_processing');   // a draft notice is not enough
    expect(groups[0].values).not.toContain('user_authentication'); // no static catalogue (2026-11-13)
    expect(groups[0].values).not.toContain('kyc_verification'); // already on the screen
    expect(groups[0].disabled.every(Boolean)).toBe(true);
    expect(button('+ Add purpose').disabled).toBe(true);

    // Take KYC off the screen: it can be added again.
    await click(document.querySelector('[aria-label="Remove kyc_verification"]'));
    groups = groupsNow();
    expect(groups.map((g) => g.label)).toEqual(['Has a published notice', 'No published notice yet — publish its notice in Notice design first']);
    expect(groups[0].values).toEqual(['kyc_verification']);
    expect(groups[0].disabled).toEqual([false]);
    // Nothing is ticked for you (2026-11-17: the list is multi-select).
    expect(addSelect().dataset.value).toBe('');
    expect(button('+ Add purpose').disabled).toBe(true);
    await act(async () => { addSelect().click(); });
    await act(async () => { document.querySelector('[role="option"][data-value="kyc_verification"]').click(); });
    await settle();
    expect(addSelect().dataset.value).toBe('kyc_verification');
    expect(button('+ Add purpose').disabled).toBe(false);
  });

  // Product owner, 2026-11-17: tick several purposes in the list, then add
  // them all with one button.
  it('T-PUR-31 Add purpose: several purposes ticked, all added with one press', async () => {
    const noticesApi = await import('../src/api/notices.api.js');
    noticesApi.listNotices.mockResolvedValueOnce({ data: [
      { id: 'n-kyc', code: 'NTC-002', purpose_key: 'kyc_verification', version: 3, title: 'KYC notice', body_by_language: { en: 'We collect your Aadhaar to verify you.' } },
      { id: 'n-pm', code: 'NTC-003', purpose_key: 'profile_management', version: 1, title: 'Profile notice', body_by_language: { en: 'We keep your profile details.' } },
      { id: 'n-pay', code: 'NTC-004', purpose_key: 'payment_processing', version: 2, title: 'Payment notice', body_by_language: { en: 'We take card payments.' } }
    ] });
    await renderPage();
    await newScreen();
    await goToStep('Purposes & data');
    expect(button('+ Add purpose').disabled).toBe(true);

    await act(async () => { addSelect().click(); });
    for (const key of ['kyc_verification', 'payment_processing']) {
      // eslint-disable-next-line no-await-in-loop
      await act(async () => { document.querySelector(`[role="option"][data-value="${key}"]`).click(); });
    }
    await settle();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull(); // stays open while ticking
    expect(addSelect().textContent).toContain('2 selected');
    expect(button('+ Add purpose').textContent).toContain('+ Add purposes (2)');

    await click(button('+ Add purpose'));
    const onScreen = [...document.querySelectorAll('[aria-label^="Remove "]')].map((b) => b.getAttribute('aria-label'));
    expect(onScreen).toEqual(['Remove kyc_verification', 'Remove payment_processing']);
    // The choice is cleared, and what was added is no longer offered.
    expect(addSelect().dataset.value).toBe('');
    await act(async () => { addSelect().click(); });
    expect(document.querySelector('[role="option"][data-value="kyc_verification"]')).toBeNull();
  });

  // Product owner, 2026-11-17: smaller data-item chips in the editor.
  it('T-UI-09 the editor’s data-item chips are the compact kind', async () => {
    await renderPage();
    await openScreen();
    await goToStep('Purposes & data');
    const chips = [...document.querySelectorAll('[data-item-chip]')];
    // Each chip: the item, ticked (✓ is aria-pressed), named in words with its code.
    expect(chips.map((chip) => `${chip.getAttribute('aria-pressed') === 'true' ? '✓ ' : '+ '}${chip.dataset.itemCode}`))
      .toEqual(['✓ AadhaarNumber', '✓ PANNumber', '✓ Name']);
    expect(chips.every((chip) => chip.dataset.size === 'compact')).toBe(true);
  });

  it('T-LINT-20 the preference-centre check is never a warning: hidden until one is published, then a tick', async () => {
    await renderPage();
    await openScreen('Sign Up');
    await goToStep('Review & publish');
    expect(text()).not.toContain('The application has a published preference centre');
    expect(text()).not.toContain('nowhere to withdraw');

    // A published preference centre for the application: the check shows, ticked.
    savedScreens.push({
      ...structuredClone(savedScreens[0]), id: 'srv-2', display_id: 'SCR-002', name: [{ en: 'My consents' }],
      widget_type: 'prefcenter', status: 'published', version: 1
    });
    act(() => root.unmount());
    root = createRoot(container);
    await renderPage();
    await openScreen('Sign Up');
    await goToStep('Review & publish');
    expect(text()).toContain('The application has a published preference centre');
    expect(text()).toContain('Checks · DPDP S.5 & S.6');
    expect(text()).toContain('17 of 17 checks pass');
  });

  it('runs the server’s own lint rules — a purpose with no record and no notice fails', async () => {
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    // C16 (a published preference centre) is not listed while there is none
    // (2026-11-13): no warning, so the 17 others are all there is.
    expect(text()).toContain('16 of 16 checks pass');
    expect(text()).not.toContain('must be fixed before');

    // A purpose with no published notice can no longer be added (T-PUR-30):
    // picking it does nothing.
    await goToStep('Purposes & data');
    await act(async () => { addSelect().click(); });
    await act(async () => { document.querySelector('[role="option"][data-value="payment_processing"]').click(); });
    await settle();
    expect(button('+ Add purpose').disabled).toBe(true);

    // A screen saved before that rule can still hold one: the checks say so.
    act(() => root.unmount());
    savedScreens[0].purpose_blocks.en.push({
      purpose_key: 'order_processing', title: 'Order processing', activity: 'Ship your order',
      items: ['Name'], retention_text: '1 year', notice_id: null, notice_version: null
    });
    root = createRoot(container);
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    expect(text()).toMatch(/\d+ of 16 checks pass/);
    expect(text()).toContain('must be fixed before it can be sent for approval or published.');
    expect(text()).toContain('unknown: order_processing');         // no Purpose record
    expect(text()).toContain('no notice for: order_processing');   // no notice
  });

  it('T-SELF-16 an Organization Admin approves and publishes their own screen with one button (no request)', async () => {
    savedScreens[0].languages = { en: true };
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    expect(button('Request approval')).toBeUndefined();
    expect(text()).toContain('Ready. You can approve and publish this screen yourself.');
    await click(button('Approve & publish'));
    expect(consentApi.approveAndPublishScreen).toHaveBeenCalledWith('srv-1');
    expect(consentApi.requestApproval).not.toHaveBeenCalled();
    expect(text()).toContain('By Ananya Sen (own change)');
    expect(button('Approve & publish')).toBeUndefined();
  });

  it('once approval is requested, Approve appears — and approving unlocks Publish', async () => {
    savedScreens[0].languages = { en: true };
    savedScreens[0].status = 'pending_approval';
    savedScreens[0].approval = { status: 'pending' };
    await renderPage();
    await openScreen();
    expect(button('Approve').disabled).toBe(false);
    await click(button('Approve'));
    expect(text()).toContain('Publish is unlocked — you can publish this screen now.');
    expect(button('Approve')).toBeUndefined();
    expect(button('Publish').disabled).toBe(false);
  });

  it('an App Admin requests approval and never sees an Approve button', async () => {
    roles = ['AppAdmin'];
    await renderPage();
    await openScreen();
    expect(button('Request approval').disabled).toBe(false);
    expect(button('Approve')).toBeUndefined();
  });

  it('changing an approved screen cancels the approval and says why', async () => {
    savedScreens[0].languages = { en: true };
    savedScreens[0].status = 'approved';
    savedScreens[0].approval = { status: 'approved' };
    await renderPage();
    await openScreen();
    await goToStep('Purposes & data');
    expect(button('Publish').disabled).toBe(false);

    await click(document.querySelector('[aria-label="Remove kyc_verification"]'));

    expect(text()).toContain('You changed this screen after approval');
    expect(button('Publish')).toBeUndefined();
    expect(text()).not.toContain('Publish is unlocked');
  });

  it('a published screen keeps its approval, but with nothing changed Publish stays locked', async () => {
    Object.assign(savedScreens[0], {
      status: 'published', version: 2, has_unpublished_changes: false,
      approval: { status: 'approved', requested_by: 'u-subha', approved_by: 'u-ananya', approved_at: '2026-09-18T12:32:52Z' }
    });
    await renderPage();
    await openScreen();
    await goToStep('Purposes & data');
    expect(text()).toContain('Live as version 2. Nothing has changed since');
    expect(text()).not.toContain('Publish is unlocked');
    expect(button('Publish')).toBeUndefined();

    // An edit means there is something new — which needs approval again.
    await click(document.querySelector('[aria-label="Remove kyc_verification"]'));
    expect(text()).toContain('You changed this screen after approval was given');
    expect(text()).not.toContain('Nothing has changed since');
    expect(button('Publish')).toBeUndefined();
  });

  it('requesting approval saves the latest edits first, so the approver sees them', async () => {
    roles = ['AppAdmin'];
    await renderPage();
    await openScreen();
    await goToStep('Purposes & data');
    await click(document.querySelector('[aria-label="Remove kyc_verification"]'));
    await click(button('Request approval'));

    expect(consentApi.patchScreen).toHaveBeenCalledTimes(1);
    const sentBlocks = consentApi.patchScreen.mock.calls[0][1].purpose_blocks.en.map((b) => b.purpose_key);
    expect(sentBlocks).toEqual(['profile_management']); // the removal was saved
    expect(consentApi.patchScreen.mock.invocationCallOrder[0])
      .toBeLessThan(consentApi.requestApproval.mock.invocationCallOrder[0]);
  });

  // The preview must match what the SDK shows a real user: the purpose TITLE
  // (the key is an id), and the notice readable right there (S.5(1)).
  it('the preview shows purpose titles and opens the notice text', async () => {
    await renderPage();
    await openScreen();
    await showFullPreview();
    const previewNames = () => [...preview().querySelectorAll('.purpose .name')].map((n) => n.textContent);
    expect(previewNames()).toEqual(['KYC verification', 'Profile management']);
    expect(previewNames()).not.toContain('kyc_verification');

    // Each purpose has its own notice (owner, 2026-11-29; it was one box
    // under the purposes from 2026-11-17).
    const viewNotice = () => [...preview().querySelectorAll('button')].filter((b) => b.textContent.trim() === 'View notice');
    expect(viewNotice()).toHaveLength(2);
    await click(viewNotice()[0]);
    expect(previewText()).toContain('We collect your Aadhaar to verify you.');
    expect(previewText()).not.toContain('We keep your profile details.');
    await click(viewNotice()[0]);
    expect(previewText()).toContain('We keep your profile details.');
    expect([...preview().querySelectorAll('.notice [data-notice-of]')].map((part) => part.dataset.noticeOf))
      .toEqual(['kyc_verification', 'profile_management']);
    expect(inPreview('Hide notice')).toBeDefined();
  });

  // §3.10: the design is a document in the database. There is no design panel
  // in the editor — the preview draws the blocks that document lists, in its
  // order, with its wording, exactly as the SDK does.
  it('the preview draws the screen’s design document, block by block', async () => {
    roles = ['AppAdmin'];
    savedScreens[0].design = {
      styles: { radius_card: '0px', radius_button: '0px', width: '520px', font: 'Georgia, serif', text: '#111' },
      // Rights line first, no header, and no notice link.
      layout: [
        { block: 'rights' },
        { block: 'purposes', show_activity: true, show_items: true, show_notice_link: false, item_label_style: 'spaced' },
        { block: 'buttons' }
      ],
      strings: { en: { agree: 'Yes, use my data', not_now: 'Later', rights: 'Withdraw whenever you like.' } },
      css: ''
    };
    await renderPage();
    await openScreen();
    await showFullPreview();

    // The design's style tokens reach the SDK as CSS variables.
    const style = preview().querySelector('.dpdp').getAttribute('style');
    expect(style).toContain('--radius-card: 0px');
    expect(style).toContain('--width: 520px');
    const card = preview().querySelector('.card');
    expect(card.querySelector('.head')).toBeNull();                       // no header block
    const body = card.querySelector('.body');
    expect([...body.children].map((c) => c.className.split(' ')[0]))
      .toEqual(['rights', 'purposes', 'foot']);                          // the design's order
    expect(card.textContent).toContain('Withdraw whenever you like.');
    expect(card.textContent).toContain('Aadhaar Number');  // spaced labels
    expect(card.textContent).toContain('Retention period: 8 years (RBI)'); // each purpose says it (owner, 2026-11-29)
    expect(card.querySelector('[data-action="submit"]').textContent).toBe('Yes, use my data');
    expect([...card.querySelectorAll('button')].some((b) => b.textContent === 'View notice')).toBe(false);
    expect(text()).not.toContain('Design · saved with the screen'); // no design panel

    // Saving sends the screen's content; the design belongs to its template.
    await goToStep('Purposes & data');
    await click(document.querySelector('[aria-label="Remove profile_management"]'));
    await click(button('Save draft'));
    const sent = consentApi.patchScreen.mock.calls[0][1];
    expect(sent.theme).toBeUndefined();
    expect(sent.purpose_blocks.en.map((b) => b.purpose_key)).toEqual(['kyc_verification']);
  });

  // §3.11 — one Translate button; the preview then shows the language as a
  // user will see it. There is no review or approve step.
  it('translates, and the preview shows the whole screen in that language', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    await renderPage();
    await openScreen();
    await showFullPreview();
    await goToStep('Notice & languages');

    await click(previewChip('தமிழ்'));
    expect(text()).toContain('Not translated yet');

    await click(button('Translate'));
    expect(consentApi.translateScreen).toHaveBeenCalledTimes(1);

    expect(previewText()).toContain('[ta] KYC verification');
    expect(previewText()).toContain('[ta] I agree to the selected purposes');
    expect(text()).not.toContain('Not translated yet');
    expect(button('Edit text')).toBeUndefined();
    expect(button('Approve TA')).toBeUndefined();
  });

  it('the preview toggles can be switched, without pre-ticking anything', async () => {
    await renderPage();
    await openScreen();
    await showFullPreview();
    await goToStep('Review & publish');
    const toggle = preview().querySelector('input[data-purpose="kyc_verification"]');
    expect(toggle.checked).toBe(false);                    // never pre-ticked
    await click(toggle);
    expect(toggle.checked).toBe(true);
    expect(text()).toContain('16 of 16 checks pass'); // "No pre-ticked toggles" still passes
  });

  it('a new screen is listed as not saved, then takes the server’s id on save', async () => {
    await renderPage();
    await newScreen();
    await backToList();
    const fresh = () => rows().find((r) => r.textContent.includes('Untitled consent screen'));
    expect(fresh().textContent).toContain('not saved');
    await click(fresh());
    await click(button('Save draft'));
    await backToList();
    expect(fresh().textContent).toContain('SCR-002');
    expect(rows()).toHaveLength(2);
  });
});

// The step tracker (2026-11-11): ① Design → ② Translate → ③ Approval →
// ④ Publish, one sentence on who acts next, and only that person's button.
describe('Step tracker — on the way to going live', () => {
  const step = (key) => document.querySelector(`[data-step="${key}"]`);
  const nextStep = () => document.querySelector('[data-testid="next-step"]').textContent;
  const mainButtons = () => [...document.querySelectorAll('[data-next-step-action]')]
    .map((b) => b.textContent.trim());
  // The four steps are on the Review & publish step; the sentence and the
  // button are in the action bar under every step.
  async function renderAtReview() {
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
  }

  it('T-STEP-01 shows each step\'s state; a DPO translates first, then may approve and publish their own change', async () => {
    roles = ['DPO'];
    await renderAtReview();                                   // EN + BN, Bengali not translated
    expect(step('design').dataset.state).toBe('done');
    expect(step('translate').dataset.state).toBe('todo');
    expect(step('translate').textContent).toContain('0 of 1 languages');
    expect(step('approval').dataset.state).toBe('todo');
    expect(step('publish').dataset.state).toBe('todo');
    // Every language goes live with it, so translation comes first.
    expect(nextStep()).toBe('Translate the remaining 1 language before approving and publishing.');
    expect(mainButtons()).toEqual(['Translate the remaining 1 language']);
  });

  it('T-STEP-02 names who asked and who approved, with the date, and offers only the next button', async () => {
    savedScreens[0].languages = { en: true };
    savedScreens[0].status = 'pending_approval';
    savedScreens[0].approval = { status: 'pending', requested_by_name: 'Ravi Kumar', requested_at: '2026-11-11T09:00:00Z' };
    consentApi.approveScreen.mockResolvedValueOnce({
      status: 'approved',
      approval: { status: 'approved', requested_by_name: 'Ravi Kumar', approved_by_name: 'Ananya Sen', approved_at: '2026-11-12T10:00:00Z' }
    });
    await renderAtReview();
    expect(step('approval').dataset.state).toBe('active');
    expect(nextStep()).toBe('Approval requested by Ravi Kumar on 11 Nov. Check the screen, then approve it.');
    expect(mainButtons()).toEqual(['Approve']);

    await click(button('Approve'));
    expect(step('approval').dataset.state).toBe('done');
    expect(step('approval').textContent).toContain('By Ananya Sen');
    expect(nextStep()).toBe('Approved by Ananya Sen on 12 Nov. Publish is unlocked — you can publish this screen now.');
    expect(mainButtons()).toEqual(['Publish (v1)']);
  });

  it('T-STEP-03 the person who asked sees that they are waiting, not a greyed-out button', async () => {
    roles = ['AppAdmin'];
    savedScreens[0].status = 'pending_approval';
    savedScreens[0].approval = { status: 'pending', requested_by_name: 'Ravi Kumar', requested_at: '2026-11-11T09:00:00Z' };
    await renderAtReview();
    expect(nextStep()).toBe('Approval requested by Ravi Kumar on 11 Nov. Waiting for a DPO or Organization Admin to approve.');
    expect(mainButtons()).toEqual([]);
    expect(button('Request approval')).toBeUndefined();
  });

  it('T-STEP-05 translations made before the English changed are "out of date", and the button updates them', async () => {
    savedScreens[0].languages = { en: true, ta: true, hi: true };
    savedScreens[0].approval = { status: 'approved', approved_at: '2026-09-27T12:00:00Z' };
    savedScreens[0].translations = { ta: { status: 'stale' }, hi: { status: 'stale' } };
    savedScreens[0].purpose_blocks.ta = fakeTranslation('ta').purpose_blocks.ta;
    savedScreens[0].purpose_blocks.hi = fakeTranslation('hi').purpose_blocks.hi;
    await renderAtReview();
    expect(step('translate').textContent).toContain('0 of 2 languages · 2 out of date');
    expect(nextStep()).toBe('Approved on 27 Sep. The English changed after the 2 languages were translated, so translate them again before publishing.');
    expect(mainButtons()).toEqual(['Update 2 translations']);

    await click(button('Update 2 translations'));
    expect(consentApi.translateScreen.mock.calls.map((call) => call[1][0]).sort()).toEqual(['hi', 'ta']);
    expect(nextStep()).toBe('Approved on 27 Sep. Publish is unlocked — you can publish this screen now.');
  });

  it('T-STEP-04 a live screen with nothing new says so, and ④ is done', async () => {
    Object.assign(savedScreens[0], {
      languages: { en: true }, status: 'published', version: 3, has_unpublished_changes: false,
      approval: { status: 'approved', approved_by_name: 'Ananya Sen' }
    });
    await renderAtReview();
    expect(step('publish').dataset.state).toBe('done');
    expect(step('publish').textContent).toContain('Live · v3');
    expect(step('approval').dataset.state).toBe('done');      // the live version was approved
    expect(nextStep()).toBe('Live as version 3. Nothing has changed since — edit the screen to prepare version 4; it will need approval again.');
    expect(mainButtons()).toEqual([]);
  });
});

// Translate (2026-11-11): one request per language, several at once, with a
// progress panel — and nothing on the page pretends to be saving meanwhile.
describe('Translate — one request per language, with progress', () => {
  const doneBlocks = (language) => fakeTranslation(language).purpose_blocks[language];
  const finishNext = async () => { await act(async () => { translator.pending.shift().finish(); }); await settle(); };
  const chip = (language) => document.querySelector(`[data-translation="${language}"]`);

  it('T-TRN-01 sends one request per language still to do, at most 4 at a time, and shows progress', async () => {
    savedScreens[0].languages = { en: true, ta: true, hi: true, bn: true, mr: true, gu: true, kn: true };
    // Bengali is already done, so it is not sent again.
    savedScreens[0].translations = { bn: { status: 'approved' } };
    savedScreens[0].purpose_blocks.bn = doneBlocks('bn');
    translator.hold = true;
    await renderAtLanguages();

    await click(button('Translate'));
    expect(consentApi.translateScreen).toHaveBeenCalledTimes(4);
    expect(text()).toContain('Translating 0 of 5 languages');
    // The first four in the usual language order are on their way; Tamil waits.
    expect(chip('gu').dataset.state).toBe('working');
    expect(chip('ta').dataset.state).toBe('waiting');

    await finishNext();                       // one finishes → the fifth starts
    expect(consentApi.translateScreen).toHaveBeenCalledTimes(5);
    expect(text()).toContain('Translating 1 of 5 languages');

    while (translator.pending.length) await finishNext(); // eslint-disable-line no-await-in-loop
    expect(text()).toContain('All 5 languages translated');
    expect(consentApi.translateScreen.mock.calls.map((call) => call[1][0]).sort()).toEqual(['gu', 'hi', 'kn', 'mr', 'ta']);
    expect(chip('bn')).toBeNull();
  });

  it('T-TRN-02 a language that fails is marked, the others still land, and Retry asks again for that one only', async () => {
    savedScreens[0].languages = { en: true, ta: true, hi: true };
    translator.fail.add('hi');
    await renderAtLanguages();

    await click(button('Translate'));
    expect(text()).toContain('1 of 2 languages translated · 1 failed');
    expect(chip('ta').dataset.state).toBe('done');
    expect(chip('hi').dataset.state).toBe('failed');
    expect(chip('hi').title).toContain('Sarvam answered 500');

    translator.fail.clear();
    consentApi.translateScreen.mockClear();
    await click(button('Retry failed'));
    expect(consentApi.translateScreen.mock.calls.map((call) => call[1])).toEqual([['hi']]);
    expect(text()).toContain('All 2 languages translated');
  });

  it('T-TRN-03 while translating, nothing pretends to save, and the buttons that wait say why', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    savedScreens[0].approval = { status: 'approved' };
    translator.hold = true;
    await renderAtLanguages();
    // Approved, but Tamil is not translated: the next step is to translate it.
    expect(text()).toContain('Translate the remaining 1 language before publishing.');
    expect(button('Publish')).toBeUndefined();

    await click(button('Translate the remaining 1 language'));
    expect(text()).not.toContain('Saving…');
    expect(button('Save draft').textContent.trim()).toBe('Save draft');
    for (const label of ['Save draft', 'Translate']) {
      expect(button(label).disabled).toBe(true);
      expect(button(label).title).toBe('Wait for the translation to finish');
    }
    expect(text()).toContain('Translating — saving, approval and publishing wait until it finishes.');

    await finishNext();
    expect(button('Save draft').disabled).toBe(false);
    expect(text()).toContain('Publish is unlocked');
    expect(button('Publish').disabled).toBe(false);
  });

  it('T-TRN-04 when every language is already translated, nothing is sent', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    savedScreens[0].translations = { ta: { status: 'approved' } };
    savedScreens[0].purpose_blocks.ta = doneBlocks('ta');
    await renderAtLanguages();

    await click(button('Translate'));
    expect(consentApi.translateScreen).not.toHaveBeenCalled();
    expect(text()).toContain('Every language is already translated');
  });
});

// "All languages": one tick for English plus all 22, then Translate does them all.
describe('Languages dropdown — All languages', () => {
  const allBox = () => languageBox('All languages');

  it('ticks all 22 languages at once, and Translate sends every one', async () => {
    await renderAtLanguages();
    await click(button('Languages:'));
    await click(allBox());
    expect(button('Languages:').textContent).toContain('Languages: All languages');
    const boxes = [...document.querySelectorAll('label input[type="checkbox"]')];
    expect(boxes).toHaveLength(24);
    expect(boxes.every((box) => box.checked)).toBe(true);
    // The row: two, then "…", with all 23 in the tooltip.
    await backToList();
    expect(rows()[0].querySelector('[data-row-languages]').textContent).toBe('EN/AS/BN/…');
    expect(rows()[0].querySelector('[data-row-languages]').title.split(', ')).toHaveLength(23);

    await openScreen();
    await goToStep('Notice & languages');
    await click(button('Translate'));
    // One request per language (2026-11-11), each for exactly one language.
    expect(consentApi.translateScreen).toHaveBeenCalledTimes(22);
    expect(consentApi.translateScreen.mock.calls.every((call) => call[1].length === 1)).toBe(true);
    expect(text()).toContain('All 22 languages translated');
    const saved = consentApi.patchScreen.mock.calls.at(-1)[1].languages;
    expect(Object.values(saved).filter(Boolean)).toHaveLength(23);
  });

  it('unticking it goes back to English only', async () => {
    await renderAtLanguages();
    await click(button('Languages:'));
    await click(allBox());
    await click(allBox());
    expect(button('Languages:').textContent).toContain('Languages: English only');
    // (The English row itself — the All row also mentions English.)
    expect([...document.querySelectorAll('label')].find((l) => l.textContent.startsWith('English')).querySelector('input').checked).toBe(true);
    expect(languageBox('हिन्दी').checked).toBe(false);
  });

  it('shows as partly ticked when only some languages are chosen', async () => {
    await renderAtLanguages();                       // the saved screen offers EN and BN
    await click(button('Languages:'));
    expect(allBox().checked).toBe(false);
    expect(allBox().indeterminate).toBe(true);
  });
});

// docs/design-lint.md — C15 (S.6(3)): no DPO contact, no approval request.
describe('Design lint — the DPO / Grievance Officer contact', () => {
  it('without one, C15 fails and Request approval stays off, naming it', async () => {
    const settingsApi = await import('../src/api/settings.api.js');
    settingsApi.getOrganization.mockResolvedValueOnce({ grievance_contact: { name: 'Priya', email: '', phone: '' } });
    roles = ['AppAdmin'];
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    expect(text()).toContain('1 must be fixed before it can be sent for approval or published.');
    expect(text()).toContain('add an email or phone in Settings → Organization → DPO / Grievance Officer');
    const ask = button('Request approval');
    expect(ask.disabled).toBe(true);
    expect(ask.title).toBe('Fix first: C15 A DPO / Grievance Officer contact is set');
  });
});

// The preview draws what the SDK draws: the rights line, with who to contact
// about a grievance (S.6(3)) in it — one line since 2026-11-18.
describe('Live preview — the Grievance Officer contact', () => {
  it('shows the contact saved in Settings in the rights line', async () => {
    await renderPage();
    await openScreen();
    expect(preview().querySelector('.rights').textContent)
      .toBe('Withdraw anytime (as easily as given) · Complain to DPBI · Grievance Officer: Priya · dpo@reddington.in');
  });

  it('leaves the line out when no contact is saved', async () => {
    const settingsApi = await import('../src/api/settings.api.js');
    settingsApi.getOrganization.mockResolvedValueOnce({ grievance_contact: { name: '', email: '', phone: '' } });
    await renderPage();
    await openScreen();
    expect(previewText()).toContain('Withdraw anytime (as easily as given)');
    expect(previewText()).not.toContain('Grievance Officer:');
  });
});

// 23 chips wrapped over four lines and pushed the screen out of view, so past
// six languages the preview switch becomes one dropdown.
describe('Preview language switch', () => {
  const picker = () => [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Preview in');
  const options = () => [...document.querySelectorAll('[role="option"]')];

  it('shows chips while there are few languages', async () => {
    await renderAtLanguages();                                   // this screen offers EN and BN
    expect(picker()).toBeUndefined();
    expect(previewChip('English')).toBeDefined();
    expect(previewChip('বাংলা')).toBeDefined();
  });

  it('becomes one picker when All languages is ticked, and still switches the preview', async () => {
    await renderAtLanguages();
    await click(button('Languages:'));
    await click(languageBox('All languages'));
    expect(previewChip('English')).toBeUndefined();       // no more wrapped chip rows
    expect(picker().textContent).toContain('English');
    expect(text()).toContain('Preview in · 23');

    // The list shows every language, in its own script and in English.
    await click(picker());
    expect(options()).toHaveLength(23);
    expect(options().map((o) => o.textContent.replace('✓', '').trim()).slice(0, 3))
      .toEqual(['EnglishEnglish', 'অসমীয়াAssamese', 'বাংলাBengali']);

    await click(options().find((o) => o.textContent.includes('Tamil')));
    expect(picker().textContent).toContain('தமிழ்');
    expect(options()).toHaveLength(0);                    // the list closed
    expect(text()).toContain('Not translated yet');       // the preview followed
  });
});

// The preview draws what the SDK draws: the data items in the language being
// previewed (lib/piiWords.js — the server sends the same names).
describe('Live preview — data item names', () => {
  it('shows the item names of the language being previewed', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    await renderPage();
    await openScreen();
    await showFullPreview();
    const chips = () => [...preview().querySelectorAll('.chip')].map((c) => c.textContent);
    expect(chips()).toContain('AadhaarNumber');

    await click(previewChip('தமிழ்'));
    expect(chips()).not.toContain('AadhaarNumber');
    expect(chips()).toContain(PII_WORDS.ta.AadhaarNumber);
  });
});

// The live preview is the SDK's own drawing (2026-11-12): the same widget the
// application shows — only not pinned over the page, and without the dark
// background. Two widget types since 2026-12-22 (owner): the consent banner
// and its preference centre.
describe('Live preview — drawn by the SDK, for the banner and the preference centre', () => {
  const frameClass = () => preview().querySelector('.dpdp').firstElementChild.className;
  const previewStyles = () => [...preview().querySelectorAll('style')].map((tag) => tag.textContent).join('\n');
  const previewTab = (label) => [...document.querySelectorAll('[data-testid="preview-types"] button')].find((b) => b.textContent === label);
  const stateTab = (label) => [...document.querySelectorAll('[data-testid="preview-states"] button')].find((b) => b.textContent.trim() === label);
  // The saved banner and its preference centre, as one group.
  function asPair() {
    savedScreens[0].group_id = 'g1';
    savedScreens.push({ ...structuredClone(savedScreens[0]), id: 'srv-2', display_id: 'SCR-002', widget_type: 'prefcenter' });
  }

  it('T-PREVIEW-01 Consent banner: the SDK\'s own bar, with Reject all | Accept all and Manage preferences, drawn inside the preview stage', async () => {
    await renderPage();
    await openScreen();
    expect(document.querySelector('[data-sdk-preview]').dataset.sdkPreview).toBe('banner');
    expect(frameClass()).toBe('banner');
    expect(inPreview('Reject all')).toBeDefined();
    expect(inPreview('Accept all')).toBeDefined();
    expect(inPreview('Manage preferences')).toBeDefined();
    // Drawn inside the preview stage (2026-11-29): it sits on the stage's
    // host page, not over the editor.
    expect(previewStyles()).toMatch(/\.overlay, \.banner \{[^}]*position: absolute;/);
    expect(document.querySelector('[data-device-frame] [data-sdk-preview]')).not.toBeNull();
    expect(document.querySelector('[data-preview-frame]')).toBeNull();     // no hand-made frame any more
  });

  it('T-PREVIEW-03 the banner\'s "Manage preferences" state: every purpose, with I agree and Not now', async () => {
    await renderPage();
    await openScreen();
    await click(stateTab('Manage preferences'));
    expect(frameClass()).toBe('overlay expanded'); // drawn like the preference centre (W-6)
    expect(inPreview('I agree to the selected purposes')).toBeDefined();
    expect(inPreview('Not now')).toBeDefined();
    expect(preview().querySelector('input[data-purpose="kyc_verification"]').checked).toBe(false);
  });

  it('T-PREVIEW-04 Preference center: Save (only after a change) and Close, not I agree / Not now', async () => {
    asPair();
    await renderPage();
    await openScreen();
    await click(previewTab('Preference center'));
    expect(document.querySelector('[data-sdk-preview]').dataset.sdkPreview).toBe('prefcenter');
    expect(inPreview('I agree to the selected purposes')).toBeUndefined();
    expect(inPreview('Not now')).toBeUndefined();
    // Close is the × in the header's corner (2026-11-13), named for screen readers.
    expect(preview().querySelector('.head button[data-action="close"]').getAttribute('aria-label')).toBe('Close');
    expect(inPreview('Save').disabled).toBe(true);
    await click(preview().querySelector('input[data-purpose="kyc_verification"]'));
    expect(inPreview('Save').disabled).toBe(false);
  });
});

// 2026-11-17: while the screens load, a skeleton laid out like the page — and
// never "No consent screens yet" before the list has arrived. Phase 4: the
// list's skeleton by default; the designer's (with its preview) when the
// address opens a screen.
describe('Consent manager — loading skeleton', () => {
  it('T-SKEL-02 a screens-and-editor skeleton while the screens load, then the real page', async () => {
    let release;
    const listBefore = consentApi.listScreens.getMockImplementation();
    consentApi.listScreens.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    await renderPage();
    const skeleton = document.querySelector('[data-testid="consent-skeleton"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton.textContent).toContain('Loading consent screens…');
    expect(skeleton.textContent).toContain('Consent screens');
    expect(skeleton.querySelectorAll('[data-skeleton-row]').length).toBe(4);
    expect(text()).not.toContain('No consent screens yet');

    await act(async () => { release(await listBefore({})); });
    await settle();
    expect(document.querySelector('[data-testid="consent-skeleton"]')).toBeNull();

    // Opened on a screen: the editor's skeleton, with the preview.
    act(() => root.unmount());
    root = createRoot(container);
    consentApi.listScreens.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    await renderPage('/consent?screen=srv-1&step=purposes');
    expect(document.querySelector('[data-testid="consent-skeleton"] [data-skeleton-preview]')).not.toBeNull();
    await act(async () => { release(await listBefore({})); });
    await settle();
    expect(document.querySelector('[data-testid="consent-skeleton"]')).toBeNull();
  });
});

// Product owner, 2026-11-17: New screen makes one screen per widget type,
// joined in a group; publishing one publishes the whole group. Since
// 2026-12-22 (owner) there are two types and every new screen is the pair: a
// consent banner and its preference centre.
describe('Consent manager — a banner and its preference centre', () => {
  // A server screen of one type in group g1, as GET /consent-screens lists it.
  function grouped(id, displayId, widgetType, extra = {}) {
    return {
      ...structuredClone(savedScreens[0]), id, display_id: displayId, widget_type: widgetType,
      group_id: 'g1', languages: { en: true },
      purpose_blocks: { en: [structuredClone(savedScreens[0].purpose_blocks.en[0])] }, ...extra
    };
  }

  it('T-GRP-10 New screen: no widget type to choose; Save draft creates the banner and its preference centre, shown as one row', async () => {
    await renderPage();
    await newScreen();
    expect(document.querySelector('[data-testid="widget-select"]')).toBeNull();
    expect(document.querySelector('[data-testid="widget-types-select"]')).toBeNull();

    consentApi.createScreen.mockResolvedValueOnce({
      id: 'srv-b', display_id: 'SCR-002', widget_type: 'banner', group_id: 'g9', status: 'draft', approval: { status: 'none' },
      group_screens: [{
        id: 'srv-p', application_id: 'app-e', display_id: 'SCR-003', widget_type: 'prefcenter', group_id: 'g9',
        name: [{ en: 'Untitled consent screen' }], branding: { accent_hex: '#e05a00' }, languages: { en: true },
        purpose_blocks: { en: [] }, status: 'draft', version: 0, approval: { status: 'none' }, updated_on: '2026-11-17T10:00:00Z'
      }]
    });
    await click(button('Save draft'));
    expect(consentApi.createScreen).toHaveBeenCalledWith(expect.objectContaining({ widget_types: ['banner', 'prefcenter'] }));
    // One row for the screen, naming its types — not a row per type.
    await backToList();
    expect(rows()).toHaveLength(2);
    const groupRow = rows().find((r) => r.querySelector('[data-row-id="SCR-002"]'));
    expect([...groupRow.querySelectorAll('[data-row-type]')].map((c) => c.dataset.rowId)).toEqual(['SCR-002', 'SCR-003']);
    expect([...groupRow.querySelectorAll('[data-row-type]')].map((c) => c.dataset.rowType)).toEqual(['Consent banner', 'Preference center']);
  });

  it('T-GRP-11 a group is one row and one editor; publishing it updates every screen of the group', async () => {
    savedScreens = [grouped('srv-1', 'SCR-001', 'banner'), grouped('srv-2', 'SCR-002', 'prefcenter')];
    consentApi.approveAndPublishScreen.mockResolvedValueOnce({
      id: 'srv-1', status: 'published', version: 1, approval: { status: 'approved', self_approved: true },
      group_published: [{ ...grouped('srv-2', 'SCR-002', 'prefcenter'), status: 'published', version: 1, approval: { status: 'approved' } }]
    });
    await renderPage();
    expect(rows()).toHaveLength(1);
    expect([...rows()[0].querySelectorAll('[data-row-type]')].map((c) => c.dataset.rowId)).toEqual(['SCR-001', 'SCR-002']);
    expect([...rows()[0].querySelectorAll('[data-row-type]')].map((c) => c.dataset.rowType)).toEqual(['Consent banner', 'Preference center']);

    await openScreen();
    expect(text()).not.toContain('Publishing updates all');
    await click(button('Approve & publish'));
    expect(consentApi.approveAndPublishScreen).toHaveBeenCalledWith('srv-1');
    await backToList();
    expect(rows()).toHaveLength(1);
    // The version is in the state badge: "Published v1".
    expect(rows()[0].querySelector('[data-row-state]').textContent).toBe('Publishedv1');
  });

  it('T-GRP-13 Preview as: the banner and the preference centre, each drawn by the SDK', async () => {
    savedScreens = [grouped('srv-1', 'SCR-001', 'banner'), grouped('srv-2', 'SCR-002', 'prefcenter')];
    await renderPage();
    await openScreen();
    const tabs = () => [...document.querySelectorAll('[data-testid="preview-types"] button')];
    expect(tabs().map((tab) => tab.textContent)).toEqual(['Consent banner', 'Preference center']);
    expect(tabs()[0].getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('[data-sdk-preview]').dataset.sdkPreview).toBe('banner');

    await click(tabs()[1]);
    expect(document.querySelector('[data-sdk-preview]').dataset.sdkPreview).toBe('prefcenter');
    expect(text()).toContain('Live preview · Preference center');
    expect(inPreview('Save')).toBeDefined();

    // A screen on its own has no tabs.
    act(() => root.unmount());
    savedScreens = [grouped('srv-9', 'SCR-009', 'banner', { group_id: null })];
    root = createRoot(container);
    await renderPage();
    await openScreen();
    expect(document.querySelector('[data-testid="preview-types"]')).toBeNull();
  });

  it('T-GRP-12 the retired types are never offered: no Basics step and no widget type cards', async () => {
    await renderPage();
    await openScreen();
    const steps = [...document.querySelectorAll('nav[aria-label="Designer steps"] [data-step-label]')].map((node) => node.textContent);
    expect(steps).toEqual(['Purposes & data', 'Notice & languages', 'Branding', 'Review & publish']);
    expect(text()).not.toContain('Consent modal');
    expect(text()).not.toContain('Embedded form');
  });
});

// The Basics step went with the widget type picker (owner, 2026-12-22): the
// screen's name is edited in the designer's header, on every step, and the
// launcher — the round button that opens the preference centre on every page
// — is set in Branding.
describe('Consent manager — the name in the header, and the launcher (2026-12-22)', () => {
  const nameField = () => document.getElementById('consent-screen-name');
  const typeName = async (value) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(nameField(), value);
      nameField().dispatchEvent(new Event('input', { bubbles: true }));
    });
    await settle();
  };
  const launcherBox = () => document.getElementById('consent-launcher-show');
  const corner = (position) => document.querySelector(`[data-testid="launcher-position"] [data-position="${position}"]`);
  const stateTab = (label) => [...document.querySelectorAll('[data-testid="preview-states"] button')].find((b) => b.textContent.trim() === label);

  it('T-WT-20 the screen name is edited in the designer header, on every step, beside its application', async () => {
    await renderPage();
    await openScreen();
    const header = document.querySelector('[data-designer-header]');
    expect(header.querySelector('#consent-screen-name').value).toBe('Sign Up');
    expect(header.querySelector('label[for="consent-screen-name"]').textContent).toBe('Screen name');
    expect(header.textContent).toContain('Electronics market');
    await goToStep('Branding');
    await typeName('Welcome — your choices');
    await click(button('Save draft'));
    expect(consentApi.patchScreen.mock.calls[0][1].name[0]).toEqual({ en: 'Welcome — your choices' });
  });

  it('T-WT-21 an empty name fails C1, and its Fix puts the cursor in the header\'s name field', async () => {
    await renderPage();
    await openScreen();
    await typeName('');
    expect(nameField().getAttribute('aria-invalid')).toBe('true');
    await goToStep('Review & publish');
    const nameCheck = [...document.querySelectorAll('[data-check-state="fail"]')].find((row) => row.textContent.includes('The screen has an English name'));
    const fix = nameCheck.querySelector('button');
    await click(fix);
    expect(document.activeElement).toBe(nameField());
  });

  it('T-LAUNCH-20 Branding: the launcher shows bottom right by default; hiding or moving it is saved with the branding', async () => {
    await renderPage();
    await openScreen();
    await goToStep('Branding');
    expect(launcherBox().getAttribute('aria-checked')).toBe('true');
    expect(corner('bottom-right').getAttribute('aria-checked')).toBe('true');

    await click(corner('bottom-left'));
    await click(button('Save draft'));
    expect(consentApi.patchScreen.mock.calls.at(-1)[1].branding).toEqual({
      accent_hex: '#e05a00', logo_url: null, launcher: { show: true, position: 'bottom-left' }
    });

    await click(launcherBox());
    await click(button('Save draft'));
    expect(consentApi.patchScreen.mock.calls.at(-1)[1].branding.launcher).toEqual({ show: false, position: 'bottom-left' });
  });

  it('T-LAUNCH-21 the preview\'s "Launcher" state shows the round button in its corner, as the page looks once people have answered', async () => {
    savedScreens[0].branding.launcher = { show: true, position: 'bottom-left' };
    await renderPage();
    await openScreen();
    await click(stateTab('Launcher'));
    const launcher = document.querySelector('[data-device-frame] [data-dpdp-launcher]');
    expect(launcher).not.toBeNull();
    expect(launcher.getAttribute('data-position')).toBe('bottom-left');
    expect(launcher.shadowRoot.querySelector('button').getAttribute('aria-label')).toBe('Manage preferences');
    // No consent screen is open in that state.
    expect(document.querySelector('[data-sdk-preview]')).toBeNull();

    act(() => root.unmount());
    savedScreens[0].branding.launcher = { show: false, position: 'bottom-right' };
    root = createRoot(container);
    await renderPage();
    await openScreen();
    await click(stateTab('Launcher'));
    expect(document.querySelector('[data-device-frame] [data-dpdp-launcher]')).toBeNull();
    expect(text()).toContain('The launcher is off for this screen');
  });
});

// 2026-11-18: the consent screen's Approve & publish shows a spinner while it
// runs.
describe('Consent manager — Approve & publish feedback', () => {
  it('T-STEP-07 "Publishing…" with a spinner while it runs, then the button says what is next', async () => {
    savedScreens[0].languages = { en: true };
    let finish;
    consentApi.approveAndPublishScreen.mockImplementationOnce(() => new Promise((resolve) => {
      finish = () => resolve({ status: 'published', version: 1, approval: { status: 'approved', self_approved: true } });
    }));
    await renderPage();
    await openScreen();
    const step = () => stepAction();
    await act(async () => { step().click(); });
    await settle();
    expect(step().textContent).toBe('Publishing…');
    expect(step().getAttribute('aria-busy')).toBe('true');
    await act(async () => { finish(); });
    await settle();
    expect(document.body.textContent).not.toContain('Publishing…');
    // The version is in the state badge: "Published v1".
    await backToList();
    expect(rows()[0].querySelector('[data-row-state]').textContent).toBe('Publishedv1');
  });
});

// 2026-11-18 (product owner): a shorter row, and ids that mean something to
// whoever wires up the SDK — each widget type shows the id that
// showScreen({ displayId }) takes. Phase 4: the row is a table row, one
// column for each of these.
describe('Consent screens list — two lines, with the SDK ids', () => {
  function grouped(id, displayId, widgetType) {
    return {
      ...structuredClone(savedScreens[0]), id, display_id: displayId, widget_type: widgetType,
      group_id: 'g1', languages: { en: true }
    };
  }

  it('T-UI-10 name and EN/…, the state; the application and its counts; each widget type named beside its screen id', async () => {
    savedScreens = [grouped('srv-1', 'SCR-001', 'banner'), grouped('srv-2', 'SCR-002', 'prefcenter')];
    await renderPage();
    const row = rows()[0];
    expect(row.textContent).toContain('Sign Up');
    expect(row.querySelector('[data-row-languages]').textContent).toBe('EN');
    expect(row.querySelector('[data-row-state]').textContent).toBe('Draft');
    // The application, and what is on the screen.
    expect(row.querySelector('[data-row-app]').textContent).toBe('Electronics market');
    expect(row.querySelector('[data-row-counts]').textContent).toBe('2 purposes · 3 PII');
    // Each type in words next to its id — no tooltip needed.
    const chips = [...row.querySelectorAll('[data-row-type]')];
    expect(chips.map((chip) => chip.textContent)).toEqual(['BannerSCR-001', 'Pref. centerSCR-002']);
    expect(chips.every((chip) => !chip.title)).toBe(true);
    expect(row.title).toBe('');
    // The ids are shown in the list only, not again in the editor's heading.
    await openScreen();
    // One date format across the app (review R-16): was 'updated 2026-09-18'.
    expect(document.querySelector('[data-testid="screen-updated"]').textContent).toMatch(/^updated 18 Sept? 2026$/);
    expect(document.querySelector('[data-designer-header]').textContent).not.toContain('SCR-');
  });

  it('T-UI-12 the version is in the state pill, on the right: "Published v2"; a draft has none', async () => {
    savedScreens = [{ ...grouped('srv-1', 'SCR-001', 'banner'), group_id: null, status: 'published', version: 2 }];
    await renderPage();
    const pill = rows()[0].querySelector('[data-row-state]');
    expect(pill.textContent).toBe('Publishedv2');
    expect(pill.querySelector('[data-version]').textContent).toBe('v2');
    // Nothing else on the row repeats it.
    expect(rows()[0].textContent.match(/v2/g)).toHaveLength(1);

    act(() => root.unmount());
    root = createRoot(container);
    savedScreens = [{ ...grouped('srv-1', 'SCR-001', 'banner'), group_id: null, status: 'draft', version: 0 }];
    await renderPage();
    expect(rows()[0].querySelector('[data-row-state]').textContent).toBe('Draft');
  });

  it('T-UI-11 a new screen: its types, "not saved", no ids yet', async () => {
    await renderPage();
    await newScreen();
    // Every new screen is the banner and its preference centre (2026-12-22).
    await backToList();
    const row = rows().find((r) => r.textContent.includes('Untitled consent screen'));
    const chips = [...row.querySelectorAll('[data-row-type]')];
    expect(chips.map((chip) => chip.textContent)).toEqual(['Banner', 'Pref. center']);
    expect(chips.every((chip) => chip.dataset.rowId === '')).toBe(true);
    expect(row.textContent).toContain('not saved');
  });
});

// D-07 (owner, 2026-11-27): the save payload no longer loses data. Each fix
// has its own test.
describe('Consent manager — saving keeps what the server holds (D-07)', () => {
  const nameInput = () => document.querySelector('[data-field="screen-name"] input');
  async function typeName(value) {
    const input = nameInput();
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    await act(async () => {
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await settle();
  }

  it('B-1 Save draft sends the translated names back, with only the English one changed', async () => {
    savedScreens[0].name = [{ en: 'Sign Up' }, { hi: 'साइन अप' }, { bn: 'সাইন আপ' }];
    await renderPage();
    await openScreen();
    await typeName('Sign Up now');
    await click(button('Save draft'));
    expect(consentApi.patchScreen).toHaveBeenCalledTimes(1);
    expect(consentApi.patchScreen.mock.calls[0][1].name).toEqual([{ en: 'Sign Up now' }, { hi: 'साइन अप' }, { bn: 'সাইন আপ' }]);
  });

  it('B-2 a saved colour that is not one of the swatches is kept, drawn and saved as it is', async () => {
    savedScreens[0].branding = { accent_hex: '#4756B8', logo_url: null };
    await renderPage();
    await openScreen();
    expect(preview().querySelector('.dpdp').getAttribute('style')).toContain('--accent: #4756B8');
    await click(button('Save draft'));
    expect(consentApi.patchScreen.mock.calls[0][1].branding.accent_hex).toBe('#4756B8');
  });

  it('B-3 a saved logo is sent back, not nulled; a screen without one still sends null', async () => {
    savedScreens[0].branding = { accent_hex: '#e05a00', logo_url: 'https://cdn.example.in/logo.svg' };
    await renderPage();
    await openScreen();
    await click(button('Save draft'));
    expect(consentApi.patchScreen.mock.calls[0][1].branding).toEqual({
      accent_hex: '#e05a00', logo_url: 'https://cdn.example.in/logo.svg', launcher: { show: true, position: 'bottom-right' }
    });

    await backToList();
    await newScreen();
    await click(button('Save draft'));
    expect(consentApi.createScreen.mock.calls[0][0].branding.logo_url).toBeNull();
  });

  it('B-4 Save draft takes the translation status back: an English edit makes Tamil out of date, so Publish is not offered', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    savedScreens[0].translations = { ta: { status: 'approved' } };
    savedScreens[0].purpose_blocks.ta = fakeTranslation('ta').purpose_blocks.ta;
    await renderPage();
    await openScreen();
    expect(button('Approve & publish').disabled).toBe(false);

    consentApi.patchScreen.mockResolvedValueOnce({
      id: 'srv-1', display_id: 'SCR-001', status: 'draft', approval: { status: 'none' },
      translations: { ta: { status: 'stale' } }
    });
    await goToStep('Purposes & data');
    await click(document.querySelector('[aria-label="Remove profile_management"]'));
    await click(button('Save draft'));
    await goToStep('Review & publish');
    expect(document.querySelector('[data-step="translate"]').textContent).toContain('0 of 1 languages · 1 out of date');
    expect(button('Approve & publish')).toBeUndefined();
    expect(button('Update 1 translation')).toBeDefined();
  });

  it('B-9 an empty retention is saved empty, not as "not set", and C17 warns; a set retention is unchanged', async () => {
    savedScreens[0].purpose_blocks.en[1].retention_text = '';
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    const c17 = [...document.querySelectorAll('[data-check-state]')]
      .find((row) => row.textContent.includes('Every purpose says how long the data is kept'));
    expect(c17.getAttribute('data-check-state')).toBe('warn');
    expect(c17.textContent).toContain('no retention for: profile_management');

    await click(button('Save draft'));
    const sentBlocks = consentApi.patchScreen.mock.calls[0][1].purpose_blocks.en;
    expect(sentBlocks.map((block) => block.retention_text)).toEqual(['8 years (RBI)', '']);
  });
});

// B-5 / B-6 (cosmetic, fixed with the rebuild).
describe('Consent manager — preview language and application switch', () => {
  it('B-5 the preview goes back to English on another screen, and when its language is unticked', async () => {
    savedScreens[0].languages = { en: true, ta: true };
    savedScreens.push({ ...structuredClone(savedScreens[0]), id: 'srv-2', display_id: 'SCR-002', name: [{ en: 'Checkout' }] });
    await renderPage();
    await openScreen('Sign Up');
    await click(previewChip('தமிழ்'));
    expect(previewChip('தமிழ்').getAttribute('aria-pressed')).toBe('true');

    await backToList();
    await openScreen('Checkout');
    expect(previewChip('English').getAttribute('aria-pressed')).toBe('true');

    await click(previewChip('தமிழ்'));
    await goToStep('Notice & languages');
    await tickLanguages('தமிழ்');
    expect(previewChip('English').getAttribute('aria-pressed')).toBe('true');
    expect(text()).not.toContain('Not translated yet');
  });

  it('B-6 after switching application, the first screen of the new one is selected, not a blank editor', async () => {
    savedScreens.push({ ...structuredClone(savedScreens[0]), id: 'srv-f', application_id: 'app-f', display_id: 'SCR-009', name: [{ en: 'Warranty' }] });
    sharedApps = { loaded: true, appList: [{ id: 'app-e', name: 'Electronics market' }, { id: 'app-f', name: 'Fashion' }] };
    const { useConsentData } = await import('../src/features/consent/designer/useConsentData.js');
    const { result, rerender } = renderHook(() => useConsentData(CONSENT.brand_accents));
    await waitFor(() => expect(result.current.selectedKey).toBe('screen:srv-1'));

    currentApp = 'app-f';
    rerender();
    await waitFor(() => expect(result.current.selectedKey).toBe('screen:srv-f'));
    sharedApps = { loaded: false, appList: [] };
  });
});

// D-08: starting points, duplicate and archive; D-09: no autosave, an
// unsaved mark and a leave guard.
describe('Consent manager — new screens, archive and unsaved changes', () => {
  const menuItem = (label) => [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent.includes(label));

  it('a starting point fills in only the name and languages; it is saved as the banner and its preference centre', async () => {
    await renderPage();
    await click(button('New consent screen'));
    await click(menuItem('Marketing opt-in'));
    expect(document.querySelector('[data-field="screen-name"] input').value).toBe('Marketing opt-in');
    await goToStep('Purposes & data');
    expect(document.querySelectorAll('[aria-label^="Remove "]')).toHaveLength(0);
    await click(button('Save draft'));
    const body = consentApi.createScreen.mock.calls[0][0];
    expect(body.widget_types).toEqual(['banner', 'prefcenter']);
    expect(body.languages).toMatchObject({ en: true, hi: true });
    expect(body.purpose_blocks.en).toEqual([]);
  });

  it('Duplicate copies a screen here and creates it with the usual POST on Save draft', async () => {
    await renderPage();
    await click(rows()[0].querySelector('[aria-label^="Actions for"]'));
    await click(menuItem('Duplicate'));
    expect(document.querySelector('[data-field="screen-name"] input').value).toBe('Sign Up (copy)');
    expect(consentApi.createScreen).not.toHaveBeenCalled();
    await click(button('Save draft'));
    const body = consentApi.createScreen.mock.calls[0][0];
    expect(body.name).toEqual([{ en: 'Sign Up (copy)' }]);
    expect(body.purpose_blocks.en.map((block) => block.purpose_key)).toEqual(['kyc_verification', 'profile_management']);
    expect(body.widget_types).toEqual(['banner', 'prefcenter']);
  });

  it('Archive asks first, then sends the same request as /screens', async () => {
    await renderPage();
    await click(rows()[0].querySelector('[aria-label^="Actions for"]'));
    await click(menuItem('Archive'));
    expect(consentApi.archiveScreen).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"]').textContent).toContain('Archive “Sign Up”?');
    await click([...document.querySelectorAll('[role="alertdialog"] button')].find((b) => b.textContent === 'Archive'));
    expect(consentApi.archiveScreen).toHaveBeenCalledWith('srv-1');
    expect(rows()).toHaveLength(0);
  });

  it('an edit shows "Unsaved changes" until Save draft; nothing is saved on its own', async () => {
    await renderPage();
    await openScreen();
    expect(document.querySelector('[data-unsaved]')).toBeNull();
    await goToStep('Purposes & data');
    await click(document.querySelector('[aria-label="Remove kyc_verification"]'));
    expect(document.querySelector('[data-unsaved]').textContent).toBe('Unsaved changes');
    await settle();
    expect(consentApi.patchScreen).not.toHaveBeenCalled();
    await click(button('Save draft'));
    expect(consentApi.patchScreen).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-unsaved]')).toBeNull();
  });

  it('a failing check links to the step that fixes it', async () => {
    const settingsApi = await import('../src/api/settings.api.js');
    settingsApi.getOrganization.mockResolvedValueOnce({ grievance_contact: { name: 'Priya', email: 'dpo@reddington.in', phone: '' } });
    savedScreens[0].purpose_blocks.en[0].items = [];
    await renderPage();
    await openScreen();
    await goToStep('Review & publish');
    await click(button('How to fix'));
    expect(document.querySelector('[data-step-body]').dataset.stepBody).toBe('purposes');
  });
});

// C8 (2026-12-09): the Review step worked out "What changes" (the working copy
// against the live version) on every redraw — switching the preview language
// redraws it — though the screen had not changed.
describe('Consent manager — Review step', () => {
  it('T-PERF-23 switching the preview language does not work out "What changes" again', async () => {
    const changesModule = await import('../src/features/consent/designer/steps/versionChanges.js');
    savedScreens[0].languages = { en: true, ta: true };
    await renderPage();
    await openScreen('Sign Up');
    await goToStep('Review & publish');
    const workedOutBefore = changesModule.versionChanges.mock.calls.length;
    expect(workedOutBefore).toBeGreaterThan(0);

    await click(previewChip('தமிழ்'));
    await click(previewChip('English'));
    expect(previewChip('English').getAttribute('aria-pressed')).toBe('true');
    expect(changesModule.versionChanges.mock.calls.length).toBe(workedOutBefore);
  });
});

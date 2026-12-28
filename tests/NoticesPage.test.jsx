// Drives Notice design the way the bug report did: Preview notice → Edit body
// → change the retention → Request approval → Approve → Publish update.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

// A small in-memory "server" for one notice, so publish really snapshots
// whatever was saved — the behaviour the bug depended on.
const PURPOSE_AT_START = {
  key: 'kyc_verification', title: 'KYC verification',
  pii_types: ['AadhaarNumber', 'PANNumber'], retention_text: '8 years (RBI)', ropa_activity: 'Compliance'
};
// Complete for its purpose, so it passes the S.5/S.6 checks (lib/noticeLint.js).
const INITIAL_BODY = 'PRIVACY NOTICE — KYC verification\n\n'
  + '1. What we collect and why\n   Personal data: AadhaarNumber, PANNumber\n   Purpose: KYC verification\n\n'
  + '3. How long we keep it\n   8 years (RBI)\n\n'
  + 'Withdraw consent at any time.\n\n'
  + 'Grievance Officer: privacy@reddington.in\n'
  + 'Complain to the Data Protection Board of India (DPBI).';
let stored;
let purpose;
// Languages the fake translator fails on.
let failLanguages = new Set();

// The signed-in user's roles; an App Admin (who edits and asks for approval)
// unless a test says otherwise.
let roles = ['AppAdmin'];
// The app-wide application list (AppShell loads it once); not loaded unless a test says so.
let sharedApps = { loaded: false, appList: [] };
// Like the real store, the signed-in user is the same object until it
// changes (here: until a test changes `roles`). A new object on every render
// would make the page redo, on every key, the work that depends on the user.
let signedIn = { roles: '', user: null };
function signedInUser() {
  const key = roles.join(',');
  if (signedIn.roles !== key || !signedIn.user) signedIn = { roles: key, user: { roles: roles.map((role) => ({ role })) } };
  return signedIn.user;
}
const ORGANIZATION = { name: 'Reddington-Demo' };
vi.mock('react-redux', () => ({
  useSelector: (pick) => pick({
    auth: { organization: ORGANIZATION, user: signedInUser() },
    session: { currentAppId: 'app-1', ...sharedApps }
  })
}));
const navigate = vi.fn();
// The real router (the worklist keeps its state in the URL and the editor guards
// unsaved changes with useBlocker); only navigation and the page meta are spied on.
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useOutletContext: () => ({ setMeta: () => {} }),
  useNavigate: () => navigate
}));
vi.mock('../src/api/ui.api.js', () => ({ getPage: vi.fn(async () => null) }));
vi.mock('../src/api/applications.api.js', () => ({
  listApplications: vi.fn(async () => ({ data: [{ id: 'app-1', name: 'Electronics market' }] }))
}));
vi.mock('../src/api/consent.api.js', () => ({
  listPurposes: vi.fn(async () => [structuredClone(purpose)]),
  patchPurpose: vi.fn(async (id, body) => { Object.assign(purpose, body); return structuredClone(purpose); })
}));
// Settings → Organization: the DPO / Grievance Officer the draft names.
let grievanceContact = { name: 'Priya Sharma', email: 'dpo@reddington.in', phone: '' };
vi.mock('../src/api/settings.api.js', () => ({
  getOrganization: vi.fn(async () => ({ grievance_contact: grievanceContact }))
}));
vi.mock('../src/api/ai.api.js', () => ({ getAiStatus: vi.fn(async () => ({ available: true })) }));
// The real row helpers, watched: T-PERF-12 counts what typing rebuilds. The
// worklist calls piiCountText per row, the detail panel noticeSummary, the
// page previewText, and the editor's checks editorBlockersOf.
vi.mock('../src/features/notices/noticeRows.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    previewText: vi.fn(real.previewText),
    piiCountText: vi.fn(real.piiCountText),
    noticeSummary: vi.fn(real.noticeSummary),
    editorBlockersOf: vi.fn(real.editorBlockersOf)
  };
});
vi.mock('../src/api/notices.api.js', () => ({
  listNotices: vi.fn(async () => ({ data: [structuredClone(stored)] })),
  patchNotice: vi.fn(async (id, body) => {
    stored.body_by_language = { ...stored.body_by_language, ...body.body_by_language };
    if (body.translation_languages) stored.translation_languages = body.translation_languages;
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    return structuredClone(stored);
  }),
  // The server's Translate: the languages asked for, or else every ticked one
  // that is still empty. The page asks for one language per request (2026-11-11).
  translateNotice: vi.fn(async (id, languages) => {
    const translated = languages?.length ? languages : stored.translation_languages
      .filter((code) => code !== 'en' && !(stored.body_by_language[code] || '').trim());
    if (translated.some((code) => failLanguages.has(code))) {
      return { ...structuredClone(stored), translated: [], failures: translated.map((language) => ({ language, message: 'Sarvam answered 500' })) };
    }
    for (const code of translated) stored.body_by_language[code] = `[${code}] ${stored.body_by_language.en}`;
    // New text cancels an approval, as on the server.
    if (translated.length) stored.approval = { status: 'none' };
    return { ...structuredClone(stored), translated, failures: [] };
  }),
  // §3.4: ask → approve → publish, as the server enforces it.
  requestNoticeApproval: vi.fn(async () => {
    stored.approval = { status: 'pending' };
    return structuredClone(stored);
  }),
  approveNotice: vi.fn(async () => {
    stored.approval = { status: 'approved' };
    return structuredClone(stored);
  }),
  // An Organization Admin or DPO: their own change, approved and published.
  approveAndPublishNotice: vi.fn(async () => {
    stored.approval = { status: 'approved', self_approved: true, approved_by_name: 'Ananya Sen' };
    stored.version += 1;
    stored.status = 'published';
    stored.has_unpublished_changes = false;
    stored.versions.push({ version: stored.version, published_at: '2026-11-12T10:00:00Z' });
    return structuredClone(stored);
  }),
  // Publishing snapshots what the server holds — not what is in the editor.
  publishNotice: vi.fn(async () => {
    if (stored.approval?.status !== 'approved') throw new Error('needs approval');
    stored.version += 1;
    stored.status = 'published';
    // The approval stays on the published notice, as on the server.
    stored.has_unpublished_changes = false;
    stored.versions.push({ version: stored.version, published_at: '2026-09-18T10:00:00Z' });
    return structuredClone(stored);
  }),
  noticeAudio: vi.fn(async () => new Blob(['RIFF'], { type: 'audio/wav' })),
  generateNotice: vi.fn(),
  restoreOriginal: vi.fn()
}));

const noticesApi = await import('../src/api/notices.api.js');
const consentApi = await import('../src/api/consent.api.js');
const { NoticesPage: NoticesScreen } = await import('../src/features/notices/NoticesPage.jsx');
const { createMemoryRouter, RouterProvider } = await import('react-router-dom');
const { TooltipProvider } = await import('../src/components/primitives/tooltip.jsx');
// The page remembers its last lists between visits: each test starts without them.
const { forgetRememberedNotices } = await import('../src/features/notices/useNoticesData.js');

// The page inside a data router at /notices. Rendering <NoticesPage /> again
// re-renders the page (a new context value each time), as the tests expect
// after they change the signed-in user's roles.
const RenderTick = React.createContext(null);
function ScreenInRouter() {
  React.useContext(RenderTick);
  return <NoticesScreen />;
}
function NoticesPage() {
  const [router] = React.useState(() => createMemoryRouter([{ path: '*', element: <ScreenInRouter /> }], { initialEntries: ['/notices'] }));
  return (
    <TooltipProvider>
      <RenderTick.Provider value={{}}>
        <RouterProvider router={router} />
      </RenderTick.Provider>
    </TooltipProvider>
  );
}

// Data-router navigations (the worklist writes ?view= and ?sel=) build a fetch
// Request with an AbortSignal. Under jsdom the AbortController is jsdom's while
// Request is Node's, and Node rejects the foreign signal. There are no loaders,
// so the signal is never needed: drop it (as useUnsavedChangesGuard.test.jsx does).
const NodeRequest = globalThis.Request;
class RequestWithoutSignal extends NodeRequest {
  constructor(input, init = {}) {
    const { signal, ...initWithoutSignal } = init;
    super(input, initWithoutSignal);
  }
}
globalThis.Request = RequestWithoutSignal;

// Wide enough for the list and the detail side by side (1280px and up).
const originalMatchMedia = window.matchMedia;
function useWideScreen() {
  window.matchMedia = (query) => ({
    matches: query === '(min-width: 1280px)', media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; }
  });
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The page renders the whole DataTable kit and a resizable split; on a busy
// machine the first render alone can pass the 5 s default.
vi.setConfig({ testTimeout: 30000 });
let container;
let root;

beforeEach(() => {
  purpose = { id: 'p-kyc', ...PURPOSE_AT_START };
  roles = ['AppAdmin'];
  failLanguages = new Set();
  stored = {
    id: 'n-kyc', code: 'NTC-003', purpose_key: 'kyc_verification', title: 'KYC verification notice',
    status: 'published', version: 1, versions: [{ version: 1, published_at: '2026-09-17T10:00:00Z' }],
    body_by_language: { en: INITIAL_BODY, hi: null, bn: null }, translation_languages: ['en'],
    audio_keys: {}, legacy_notified: false, covers_consent_refs: []
  };
  vi.clearAllMocks();
  forgetRememberedNotices();
  useWideScreen();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  window.matchMedia = originalMatchMedia;
  window.localStorage.clear();
});

async function settle() {
  for (let i = 0; i < 3; i++) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  }
}
const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(text));
const click = async (text) => { await act(async () => { button(text).click(); }); await settle(); };
const SHEET = '[data-notice-sheet]';
const sheetText = () => document.querySelector(SHEET)?.textContent || '';
const ROW = 'tr[data-row-id]';

async function typeBody(value) {
  const el = document.querySelector(`${SHEET} textarea`);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle();
}

// §3.4: the App Admin sends the edit for approval (the editor closes), an
// OrgAdmin approves it, then it is published.
async function publishEdit() {
  await click('Request approval');
  roles = ['OrgAdmin'];
  await click('Preview notice');
  await click('Approve');
  await click('Publish update');
}

async function openEditorFromPreview() {
  await act(async () => { root.render(<NoticesPage />); });
  await settle();
  await click('Preview notice');
  await click('Edit body');
}

// With no application at all (an empty database after first-run setup) the
// page said "Loading…" for ever (2026-11-12). Now it says what to do, in the
// same empty-state style as the other pages.
describe('Notice design — loads in one round', () => {
  it('T-PERF-04 uses the app-wide application list instead of asking again', async () => {
    sharedApps = { loaded: true, appList: [{ id: 'app-1', name: 'Electronics market' }] };
    const appsApi = await import('../src/api/applications.api.js');
    appsApi.listApplications.mockClear();
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    sharedApps = { loaded: false, appList: [] };
    expect(appsApi.listApplications).not.toHaveBeenCalled();
    expect(button('Preview notice')).toBeDefined();
  });
});

describe('Notice design — no application yet', () => {
  it('T-REAL-17 says there is no application yet and offers to add one, instead of loading for ever', async () => {
    const appsApi = await import('../src/api/applications.api.js');
    appsApi.listApplications.mockResolvedValueOnce({ data: [] });
    roles = ['OrgAdmin'];
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(document.body.textContent).not.toContain('Loading');
    expect(document.body.textContent).toContain('No application yet');
    await click('Add an application');
    expect(navigate).toHaveBeenCalledWith('/settings/applications');
  });

  it('T-REAL-18 someone who cannot add applications is told who can', async () => {
    const appsApi = await import('../src/api/applications.api.js');
    appsApi.listApplications.mockResolvedValueOnce({ data: [] });
    roles = ['SupportAgent'];
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(document.body.textContent).toContain('Ask an Organization Admin to add one');
    expect(button('Add an application')).toBeUndefined();
  });
});

describe('Notice design — editing a published notice', () => {
  it('Publish update publishes the edited text, not the previously saved one', async () => {
    await openEditorFromPreview();
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    await publishEdit();

    // The edit reached the server BEFORE the publish snapshot was taken.
    expect(noticesApi.patchNotice).toHaveBeenCalledTimes(1);
    const patchOrder = noticesApi.patchNotice.mock.invocationCallOrder[0];
    const publishOrder = noticesApi.publishNotice.mock.invocationCallOrder[0];
    expect(patchOrder).toBeLessThan(publishOrder);
    expect(stored.version).toBe(2);
    expect(stored.body_by_language.en).toContain('10 years (RBI)');
    expect(stored.body_by_language.en).not.toContain('8 years (RBI)');
  });

  it('closes the editor once the edit is sent for approval', async () => {
    await openEditorFromPreview();
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    expect(document.querySelector(`${SHEET} textarea`)).not.toBeNull();
    await click('Request approval');
    expect(document.querySelector(`${SHEET} textarea`)).toBeNull();
    expect(noticesApi.requestNoticeApproval).toHaveBeenCalledTimes(1);
  });

  it('the preview shows the notice exactly as written — no second retention figure', async () => {
    await openEditorFromPreview();
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    await publishEdit();
    await click('Preview notice');
    expect(sheetText()).toContain('10 years (RBI)');
    expect(sheetText()).not.toContain('8 years (RBI)');
    expect(sheetText()).toContain('published v2');
  });

  it('flags that the purpose record still says 8 years', async () => {
    await openEditorFromPreview();
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    await publishEdit();
    expect(document.body.textContent).toContain('The purpose record says “8 years (RBI)”');
  });

  it('fixing the purpose record clears the retention warning', async () => {
    await openEditorFromPreview();
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    await publishEdit();
    expect(document.body.textContent).toContain('The purpose record says');

    const input = [...document.querySelectorAll('input')].find((i) => i.value === '8 years (RBI)');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '10 years (RBI)');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await settle();
    await click('Update purpose record');

    expect(consentApi.patchPurpose).toHaveBeenCalledWith('p-kyc', { retention_text: '10 years (RBI)' });
    expect(document.body.textContent).not.toContain('The purpose record says');
  });

  it('shows the version next to the title in the worklist', async () => {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    const titleRow = () => [...document.querySelectorAll(ROW)]
      .find((r) => r.textContent.includes('KYC verification notice'));
    expect(titleRow().textContent).toContain('v1');

    await click('Preview notice');
    await click('Edit body');
    await typeBody(INITIAL_BODY.replace('8 years (RBI)', '10 years (RBI)'));
    await publishEdit();
    expect(titleRow().textContent).toContain('v2');
  });
});


// §3.11 — a notice can be offered in any of the 23 languages, and Translate
// fills them in from English.
// Performance review (2026-12-08): every key typed in the notice editor
// redrew the whole page behind it — the worklist, the detail panel — and
// rebuilt the preview text even with the preview closed.
describe('Notice editor — typing', () => {
  it('T-PERF-12 typing in the notice editor redraws only the editor: no worklist rows, detail panel or preview text are rebuilt', async () => {
    await openEditorFromPreview();
    const noticeRows = await import('../src/features/notices/noticeRows.js');
    const counts = () => ({
      preview: noticeRows.previewText.mock.calls.length,
      worklist: noticeRows.piiCountText.mock.calls.length,
      detail: noticeRows.noticeSummary.mock.calls.length,
      checks: noticeRows.editorBlockersOf.mock.calls.length
    });
    // The page was drawn: the worklist and the detail panel are on it.
    expect(counts().worklist).toBeGreaterThan(0);
    expect(counts().detail).toBeGreaterThan(0);
    const before = counts();

    await typeBody(`${INITIAL_BODY} One.`);
    await typeBody(`${INITIAL_BODY} One. Two.`);
    await typeBody(`${INITIAL_BODY} One. Two. Three.`);

    const after = counts();
    expect(after.preview).toBe(before.preview);
    expect(after.worklist).toBe(before.worklist);
    expect(after.detail).toBe(before.detail);
    // The editor's own checks still follow the text: at most once per key.
    expect(after.checks - before.checks).toBeGreaterThan(0);
    expect(after.checks - before.checks).toBeLessThanOrEqual(3);
    expect(document.querySelector(`${SHEET} textarea`).value).toContain('Three.');
    expect(sheetText()).toContain('Unsaved changes');
  });

  it('T-PERF-13 the preview text is still built when the preview opens, and shows the saved notice', async () => {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Preview notice');
    expect(sheetText()).toContain('PRIVACY NOTICE — KYC verification');
  });
});

describe('Notice languages', () => {
  const tabs = () => [...document.querySelectorAll(`${SHEET} [data-language-tabs] button`)].map((b) => b.textContent.trim());
  async function tick(native) {
    const box = [...document.querySelectorAll(`${SHEET} label`)].find((l) => l.textContent.includes(native)).querySelector('input');
    await act(async () => { box.click(); });
    await settle();
  }

  it('offers all 23 languages, and Translate fills in the ticked ones', async () => {
    await openEditorFromPreview();
    expect(tabs()).toEqual(['English']);
    expect(button('Translate').disabled).toBe(true);   // nothing ticked yet

    await click('Languages:');
    // 23 languages, plus the "All languages" tick at the top.
    expect(document.querySelectorAll(`${SHEET} label input[type="checkbox"]`)).toHaveLength(24);
    await tick('தமிழ்');
    await tick('اردو');
    expect(tabs()).toEqual(['English', 'தமிழ் · empty', 'اردو · empty']);

    await click('Translate');
    // The ticked languages were saved first, so the server knew what to translate.
    expect(noticesApi.patchNotice).toHaveBeenCalledWith('n-kyc', expect.objectContaining({ translation_languages: ['en', 'ta', 'ur'] }));
    expect(noticesApi.patchNotice.mock.invocationCallOrder[0]).toBeLessThan(noticesApi.translateNotice.mock.invocationCallOrder[0]);
    expect(tabs()).toEqual(['English', 'தமிழ்', 'اردو']);
    await click('தமிழ்');
    expect(document.querySelector(`${SHEET} textarea`).value).toBe(`[ta] ${INITIAL_BODY}`);
  });

  it('counts every language the notice has text in, not only en/hi/bn', async () => {
    stored.body_by_language = { en: INITIAL_BODY, ta: 'தமிழ் அறிவிப்பு' };
    stored.translation_languages = ['en', 'ta', 'mr'];
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(document.body.textContent).toContain('Available in 2 of 23.');
    // Ticked but not translated: a language the notice offers is missing.
    expect(document.body.textContent).toContain('Not translated yet: mr.');

    await click('Preview notice');
    await click('Edit body');
    expect(tabs()).toEqual(['English', 'मराठी · empty', 'தமிழ்']);
  });
});

// The preview as asked for on 2026-09-22: a tab per language, Listen, and the
// approval steps (only an OrgAdmin or DPO approves).
describe('Preview notice — languages, listening and approval', () => {
  const chip = (text) => [...document.querySelectorAll(`${SHEET} [data-language-tabs] button`)].find((b) => b.textContent.trim() === text);
  const exact = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  async function openPreview() {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Preview notice');
  }

  beforeEach(() => {
    stored.body_by_language = { en: INITIAL_BODY, hi: 'हिन्दी सूचना', ta: 'தமிழ் அறிவிப்பு' };
    stored.translation_languages = ['en', 'hi', 'ta'];
    stored.listen_languages = ['en', 'hi'];          // no Tamil voice yet
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:notice-audio');
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it('shows every language in its own tab', async () => {
    await openPreview();
    expect([...document.querySelectorAll(`${SHEET} [data-language-tabs] button`)].map((b) => b.textContent.trim()))
      .toEqual(['English', 'हिन्दी', 'தமிழ்']);
    await act(async () => { chip('தமிழ்').click(); });
    await settle();
    expect(document.querySelector(`${SHEET} [data-notice-text]`).textContent).toBe('தமிழ் அறிவிப்பு');
  });

  it('plays the notice aloud where there is a voice, and says so where there is not', async () => {
    await openPreview();
    await act(async () => { chip('हिन्दी').click(); });
    await settle();
    await click('Listen');
    expect(noticesApi.noticeAudio).toHaveBeenCalledWith('n-kyc', 'hi');
    expect(document.querySelector(`${SHEET} audio`).getAttribute('src')).toBe('blob:notice-audio');

    await act(async () => { chip('தமிழ்').click(); });
    await settle();
    expect(sheetText()).toContain('Listening is not available in Tamil yet');
    expect(document.querySelector(`${SHEET} audio`)).toBeNull();
  });

  it('an App Admin asks and publishes, but cannot approve', async () => {
    roles = ['AppAdmin'];
    await openPreview();
    expect(exact('Approve')).toBeUndefined();
    expect(button('Publish update')).toBeUndefined();        // not approved yet: the next step is to ask
    await click('Request approval');
    expect(noticesApi.requestNoticeApproval).toHaveBeenCalledWith('n-kyc');
    expect(sheetText()).toContain('Approval requested. Waiting for a DPO or Organization Admin to approve.');
  });

  it('a DPO approves; then Publish turns on', async () => {
    roles = ['DPO'];
    stored.approval = { status: 'pending' };
    await openPreview();
    expect(button('Publish update')).toBeUndefined();
    await click('Approve');
    expect(noticesApi.approveNotice).toHaveBeenCalledWith('n-kyc');
    expect(exact('Approve')).toBeUndefined();
    expect(button('Publish update').disabled).toBe(false);
    await click('Publish update');
    expect(noticesApi.publishNotice).toHaveBeenCalledWith('n-kyc');
  });

  it('a Support Agent can read and listen, but has no approval buttons', async () => {
    roles = ['SupportAgent'];
    stored.approval = { status: 'pending' };
    await openPreview();
    expect(exact('Approve')).toBeUndefined();
    expect(button('Publish')).toBeUndefined();
    expect(button('Request approval')).toBeUndefined();
    expect(button('Edit body')).toBeUndefined();
    expect(button('Listen')).toBeDefined();
  });
});

// The step tracker and Translate, as on consent screens (2026-11-11):
// ① Write → ② Translate → ③ Approval → ④ Publish, one sentence on who acts
// next, and one request per language with progress.
describe('Notice — step tracker and Translate', () => {
  const step = (key) => document.querySelector(`[data-step="${key}"]`);
  const nextStep = () => document.querySelector('[data-testid="next-step"]').textContent;
  const chip = (language) => document.querySelector(`[data-translation="${language}"]`);
  const inSheet = (text) => [...document.querySelectorAll(`${SHEET} button`)].find((b) => b.textContent.trim() === text);
  async function renderPage() {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
  }

  it('T-NTC-11 a notice is translated before it is sent for approval, and the tracker says so', async () => {
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    stored.translation_languages = ['en', 'hi', 'ta'];
    await renderPage();
    expect(step('design').textContent).toContain('Write');
    expect(step('translate').dataset.state).toBe('todo');
    expect(step('translate').textContent).toContain('0 of 2 languages');
    expect(nextStep()).toBe('Translate the remaining 2 languages before sending it for approval.');
    expect(button('Request approval')).toBeUndefined();

    await click('Translate the remaining 2 languages');
    // One request per language.
    expect(noticesApi.translateNotice.mock.calls.map((call) => call[1])).toEqual([['hi'], ['ta']]);
    expect(step('translate').dataset.state).toBe('done');
    expect(nextStep()).toBe('Ready for approval. Send it to a DPO or Organization Admin to check.');
    expect(button('Request approval').disabled).toBe(false);
  });

  it('T-NTC-12 the editor translates language by language, marks a failure, and Retry asks again for it only', async () => {
    stored.translation_languages = ['en', 'hi', 'ta'];
    failLanguages = new Set(['ta']);
    await openEditorFromPreview();

    await click('Translate');
    expect(document.body.textContent).toContain('1 of 2 languages translated · 1 failed');
    expect(chip('hi').dataset.state).toBe('done');
    expect(chip('ta').dataset.state).toBe('failed');
    // The finished language is in the editor at once.
    await click('हिन्दी');
    expect(document.querySelector(`${SHEET} textarea`).value).toBe(`[hi] ${INITIAL_BODY}`);

    failLanguages = new Set();
    noticesApi.translateNotice.mockClear();
    await click('Retry failed');
    expect(noticesApi.translateNotice.mock.calls.map((call) => call[1])).toEqual([['ta']]);
    expect(document.body.textContent).toContain('All 2 languages translated');
  });

  it('T-NTC-13 while translating, Save draft does not pretend to save, and the editor buttons wait', async () => {
    stored.translation_languages = ['en', 'hi'];
    let finish;
    noticesApi.translateNotice.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    await openEditorFromPreview();
    await typeBody(`${INITIAL_BODY} (edited)`);

    await click('Translate');
    expect(inSheet('Save draft')).toBeDefined();
    expect(sheetText()).not.toContain('Saving…');
    for (const label of ['Save draft', 'Request approval', 'Translate']) {
      expect(inSheet(label).disabled).toBe(true);
      expect(inSheet(label).title).toBe('Wait for the translation to finish');
    }

    stored.body_by_language.hi = `[hi] ${stored.body_by_language.en}`;
    await act(async () => { finish({ ...structuredClone(stored), translated: ['hi'], failures: [] }); });
    await settle();
    expect(inSheet('Request approval').disabled).toBe(false);
  });

  it('T-NTC-15 a live notice that now fails a check says so: approved and live, fix it in the next version', async () => {
    const withoutContact = INITIAL_BODY.replace('Grievance Officer: privacy@reddington.in\n', '');
    stored.body_by_language = { en: withoutContact };
    stored.has_unpublished_changes = false;
    stored.approval = { status: 'none' };
    await renderPage();
    expect(step('design').dataset.state).toBe('blocked');
    expect(step('approval').dataset.state).toBe('done');
    expect(step('publish').dataset.state).toBe('done');
    expect(nextStep()).toBe('Live as version 1, but 1 design check now fails — edit the notice to fix it in version 2; it will need approval again.');
  });

  it('T-NTC-14 the approver sees who asked and when, by name', async () => {
    roles = ['OrgAdmin'];
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'pending', requested_by_name: 'Ravi Kumar', requested_at: '2026-11-11T09:00:00Z' };
    await renderPage();
    expect(step('approval').dataset.state).toBe('active');
    expect(nextStep()).toBe('Approval requested by Ravi Kumar on 11 Nov. Check the notice, then approve it.');
    expect(button('Approve').disabled).toBe(false);
  });
});

// The worklist and panel as asked for on 2026-09-22.
describe('Notice worklist and panel — status, languages, Publish', () => {
  const row = () => [...document.querySelectorAll(ROW)].find((r) => r.textContent.includes('KYC verification notice'));
  async function renderPage() {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
  }

  // The status badge, and its tone: grey, amber, blue, green.
  const status = () => [...row().querySelectorAll('[data-testid="row-state"] [data-tone]')]
    .map((badge) => [badge.textContent.trim(), badge.dataset.tone])
    .find(([text]) => /Draft|approval|Approved|Published/.test(text));
  it('the row says where the notice stands: pending approval → approved → published', async () => {
    stored.status = 'draft';
    stored.version = 0;
    stored.versions = [];
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    await renderPage();
    expect(status()).toEqual(['Draft', 'neutral']);

    await click('Preview notice');
    await click('Request approval');
    expect(status()).toEqual(['Pending approval', 'warning']);

    // Sign in as the OrgAdmin: re-render so the page sees the new roles.
    roles = ['OrgAdmin'];
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Approve');
    expect(status()).toEqual(['Approved', 'info']);

    await click('Publish');
    expect(status()).toEqual(['Published', 'success']);
    // The approval is kept (like a consent screen), yet it is not 'approved' again,
    // and the same text cannot be published twice: no Publish button, and ④ is done.
    expect(stored.approval.status).toBe('approved');
    expect(button('Publish update')).toBeUndefined();
    expect(document.querySelector('[data-step="publish"]').dataset.state).toBe('done');
  });

  it('shows two languages, then "…", with all of them in the tooltip', async () => {
    stored.body_by_language = { en: INITIAL_BODY, as: 'অসমীয়া', bn: 'বাংলা', hi: 'हिन्दी' };
    await renderPage();
    const tags = [...row().querySelectorAll('[data-language-tag]')].map((t) => t.textContent.trim());
    expect(tags).toEqual(['অসমীয়া', 'বাংলা', '…']);
    expect(row().querySelector('[title="অসমীয়া, বাংলা, हिन्दी"]')).not.toBeNull();
  });

  it('the panel has Publish where English reference version was', async () => {
    stored.body_by_language = { en: INITIAL_BODY, hi: 'हिन्दी सूचना' };
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'approved' };
    await renderPage();
    expect(button('English reference version')).toBeUndefined();
    const publishButton = button('Publish update');
    expect(publishButton.closest(SHEET)).toBeNull();          // in the panel, not the preview
    expect(publishButton.disabled).toBe(false);
    await click('Publish update');
    expect(noticesApi.publishNotice).toHaveBeenCalledWith('n-kyc');
  });

  // Performance review (2026-12-09): every action waited for all four lists
  // (the analysis page among them) to reload before the page showed its
  // result. Now the server's answer shows at once and the lists reload behind
  // it — still all four, as the request contract (TC-NET-01) records them.
  it('T-PERF-17 Publish shows the new version at once; the four lists reload behind it without holding the page', async () => {
    stored.body_by_language = { en: INITIAL_BODY, hi: 'हिन्दी सूचना' };
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'approved' };
    await renderPage();
    const uiApi = await import('../src/api/ui.api.js');
    const consentApiModule = await import('../src/api/consent.api.js');
    const pagesBefore = uiApi.getPage.mock.calls.length;
    const purposesBefore = consentApiModule.listPurposes.mock.calls.length;
    let releaseList;
    noticesApi.listNotices.mockImplementationOnce(() => new Promise((resolve) => { releaseList = resolve; }));

    await click('Publish update');
    // The reload was asked for (all four lists) and the notice list has not
    // answered — yet the worklist already shows the published version.
    expect(typeof releaseList).toBe('function');
    expect(uiApi.getPage.mock.calls.length).toBe(pagesBefore + 1);
    expect(consentApiModule.listPurposes.mock.calls.length).toBe(purposesBefore + 1);
    expect(row().textContent).toContain('v2');
    expect(button('Publish update')).toBeUndefined();

    await act(async () => { releaseList({ data: [structuredClone(stored)] }); });
    await settle();
    expect(row().textContent).toContain('v2');
  });

  it('uses the compact chip for languages in the preview', async () => {
    stored.body_by_language = { en: INITIAL_BODY, hi: 'हिन्दी सूचना', ta: 'தமிழ்' };
    await renderPage();
    await click('Preview notice');
    const chips = [...document.querySelectorAll(`${SHEET} [data-language-tabs] button`)];
    expect(chips).toHaveLength(3);
    expect(chips.every((chip) => chip.classList.contains('chip-sm'))).toBe(true);
  });
});

// The editor's Request approval: off once asked or approved, on again after an edit.
describe('Edit body — Request approval', () => {
  const requestButton = () => [...document.querySelectorAll(`${SHEET} button`)].find((b) => b.textContent.trim() === 'Request approval');

  for (const status of ['approved', 'pending']) {
    it(`is disabled while the notice is ${status}, and turns on after an edit`, async () => {
      stored.has_unpublished_changes = true;
      stored.approval = { status };
      await openEditorFromPreview();
      expect(requestButton().disabled).toBe(true);

      await typeBody(`${INITIAL_BODY} (edited)`);
      expect(requestButton().disabled).toBe(false);

      await act(async () => { requestButton().click(); });
      await settle();
      // The edit is saved first (which cancels the old approval), then asked for.
      expect(noticesApi.patchNotice.mock.invocationCallOrder[0])
        .toBeLessThan(noticesApi.requestNoticeApproval.mock.invocationCallOrder[0]);
    });
  }

  it('is disabled when nothing has changed since publishing', async () => {
    stored.has_unpublished_changes = false;
    stored.approval = { status: 'none' };
    await openEditorFromPreview();
    expect(requestButton().disabled).toBe(true);
  });
});

// Option A (2026-09-22): an approver never asks for approval, so never
// approves their own request — the same split as consent screens. Since the
// access control redesign (2026-11-12) a Support Agent may ask too.
describe('Request approval is for App Admins and Support Agents', () => {
  const inSheet = (text) => [...document.querySelectorAll(`${SHEET} button`)].find((b) => b.textContent.trim() === text);

  // An Organization Admin or DPO does not ask: they approve and publish their
  // own change in one step (2026-11-12).
  for (const approver of ['OrgAdmin', 'DPO']) {
    it(`T-SELF-17 ${approver}: no Request approval; their own change goes out with Approve & publish`, async () => {
      roles = [approver];
      stored.has_unpublished_changes = true;
      stored.approval = { status: 'none' };
      await openEditorFromPreview();
      expect(inSheet('Request approval')).toBeUndefined();
      expect(sheetText()).toContain('After saving, use Approve & publish on the notice.');

      await typeBody(`${INITIAL_BODY} (edited)`);
      expect(inSheet('Request approval')).toBeUndefined();
      expect(inSheet('Save draft').disabled).toBe(false);

      await act(async () => { document.querySelector(`${SHEET} button[aria-label="Close"]`)?.click(); });
      await settle();
      await click('Preview notice');
      expect(inSheet('Request approval')).toBeUndefined();
      expect(sheetText()).toContain('Ready. You can approve and publish this notice yourself.');
      // Nothing to approve: there is no request.
      expect(inSheet('Approve')).toBeUndefined();
      await act(async () => { inSheet('Approve & publish').click(); });
      await settle();
      expect(noticesApi.approveAndPublishNotice).toHaveBeenCalledWith('n-kyc');
      expect(noticesApi.requestNoticeApproval).not.toHaveBeenCalled();
    });
  }

  it('T-PERM-28 a Support Agent may now ask for approval of a notice', async () => {
    roles = ['SupportAgent'];
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Preview notice');
    expect(inSheet('Request approval').disabled).toBe(false);
    expect(inSheet('Approve')).toBeUndefined();
  });

  it('App Admin: sees Request approval, and no Approve', async () => {
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Preview notice');
    expect(inSheet('Request approval')).toBeDefined();
    expect(inSheet('Approve')).toBeUndefined();
  });
});

// docs/design-lint.md — the page shows the server's own S.5/S.6 checks, and
// Request approval waits until the block rules pass.
describe('Design checks — DPDP S.5 & S.6', () => {
  const inSheet = (text) => [...document.querySelectorAll(`${SHEET} button`)].find((b) => b.textContent.trim() === text);
  const withoutContact = INITIAL_BODY.replace('Grievance Officer: privacy@reddington.in\n', '');

  it('a notice missing a required part shows what to fix, and cannot be sent for approval', async () => {
    stored.body_by_language = { en: withoutContact };
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(document.body.textContent).toContain('1 to fix');
    expect(document.body.textContent).toContain('1 must be fixed before it can be sent for approval or published.');
    expect(document.body.textContent).toContain('No grievance section — who to contact with a complaint.');

    await click('Preview notice');
    expect(inSheet('Request approval').disabled).toBe(true);
    expect(inSheet('Request approval').title).toBe('Fix first: N5 Gives a real contact for grievances');
  });

  it('the editor lists what to fix while you type, and turns Request approval on once it is fixed', async () => {
    stored.body_by_language = { en: withoutContact };
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    await openEditorFromPreview();
    expect(sheetText()).toContain('To fix before approval:');
    expect(sheetText()).toContain('N5 Gives a real contact for grievances');
    expect(inSheet('Request approval').disabled).toBe(true);

    await typeBody(INITIAL_BODY);
    expect(sheetText()).toContain('All required checks pass');
    expect(inSheet('Request approval').disabled).toBe(false);
  });

  it('warnings are amber and do not stop approval', async () => {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    const marks = [...document.querySelectorAll('[data-pane="detail"] [data-check-state]')].map((m) => m.dataset.checkState);
    // N11 (not all 22 languages) is a warning; N12 (S.5(2) dispatch) is information.
    expect(marks).toContain('warn');
    expect(marks).toContain('info');
    expect(document.body.textContent).toContain('All checks pass');
  });
});

// Bug 2026-09-22: a purpose with no notice yet (a "needs design" row from the
// database) has no checks, and the page crashed reading them.
describe('A purpose with no notice yet', () => {
  it('opens the page without crashing and shows the gap', async () => {
    consentApi.listPurposes.mockResolvedValueOnce([
      structuredClone(purpose),
      { id: 'p-mkt', key: 'marketing_emails', title: 'Marketing emails', pii_types: ['EmailAddress'], retention_text: '2 years' }
    ]);
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(document.body.textContent).not.toContain('failed to render');
    expect(document.body.textContent).toContain('Marketing emails');
    expect(button('Create notice for this purpose')).toBeDefined();
  });
});

// The downstream CLI stamps a scan "20261113_075129" (runner.py). Shown as a
// graph notice's published date, it reached new Date(…).toISOString(), which
// threw and blanked the whole page (2026-11-13).
describe('Notice design — a scan date that is not a date', () => {
  it('still renders the page and previews the graph notice', async () => {
    const uiApi = await import('../src/api/ui.api.js');
    uiApi.getPage.mockResolvedValueOnce({
      needs_design: [],
      needs_rework: [{
        notice_id: 'notice-sspl-com-privacy-policy', key: 'sspl_com privacy policy', languages: ['en'],
        pii: ['EmailAddress'], items: [{ pii: 'EmailAddress', purpose: 'Advertising' }], retention: '',
        checks: [], published_on: '20261113_075129', consents_linked: 1
      }]
    });
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(container.textContent).toContain('sspl_com privacy policy');
    await click('Preview notice');
    expect(sheetText()).toContain('PRIVACY NOTICE — sspl_com privacy policy');
  });
});

// Found in the live check (2026-11-16): the page refreshes its lists after
// each generated notice, and that refresh swapped the worklist for "Loading…",
// which threw away the Generate notices progress.
describe('Generate notices on the Notices page', () => {
  it('T-GEN-29 the progress stays on screen while the page refreshes after each notice', async () => {
    consentApi.listPurposes.mockImplementationOnce(async () => [
      structuredClone(purpose),
      { id: 'p-mkt', key: 'marketing_emails', title: 'Marketing emails', pii_types: ['EmailAddress'], retention_text: '1 year' }
    ]);
    noticesApi.generateNotice.mockResolvedValue({ notice: { id: 'n-mkt', code: 'NTC-004' }, translation_failures: [], failing_checks: [] });
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    const loadsBefore = noticesApi.listNotices.mock.calls.length;

    await click('Generate notices (1)');
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle();

    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(1);
    expect(noticesApi.listNotices.mock.calls.length).toBeGreaterThan(loadsBefore);
    const progress = document.querySelector('[data-testid="generate-progress"]')?.textContent || '';
    expect(progress).toMatch(/1 of 1 notices generated/);
    expect(progress).toMatch(/Marketing emails.*NTC-004/);
  });
});

// Found in the live check (2026-11-16): after Restore original the server had
// the generated text back, but the editor still showed the edit — and Save
// would have written the edit over it again.
describe('Restore original in the editor', () => {
  it('T-GEN-30 the editor shows the generated text again, with nothing left unsaved', async () => {
    stored.status = 'draft';
    stored.generated = {
      by: 'ai', model: 'us.moonshotai.kimi-k3', generated_at: '2026-11-16T10:00:00.000Z',
      original: { title: stored.title, body_by_language: { en: INITIAL_BODY } }
    };
    noticesApi.restoreOriginal.mockImplementation(async () => {
      stored.body_by_language = { ...stored.generated.original.body_by_language };
      return structuredClone(stored);
    });
    await openEditorFromPreview();
    await typeBody(`${INITIAL_BODY}
An extra line I added.`);
    await click('Save draft');
    expect(document.querySelector(`${SHEET} textarea`).value).toContain('An extra line I added.');

    await click('Restore original');
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle();

    expect(noticesApi.restoreOriginal).toHaveBeenCalledWith('n-kyc');
    expect(document.querySelector(`${SHEET} textarea`).value).toBe(INITIAL_BODY);
    expect(sheetText()).not.toContain('Unsaved changes');
  });
});

// 2026-11-16: an application with no notice at all shows one simple message
// and the two ways to make notices, not a red "no notice" row per purpose.
describe('Notices page — no notice created yet', () => {
  const MARKETING = { id: 'p-mkt', key: 'marketing_emails', title: 'Marketing emails', pii_types: ['EmailAddress'], retention_text: '1 year' };

  // No notices; KYC and Marketing emails are the purposes. `made` collects
  // what Generate notices saves, so the lists change as they would.
  function noNoticesYet() {
    const made = [];
    const listNoticesBefore = noticesApi.listNotices.getMockImplementation();
    const listPurposesBefore = consentApi.listPurposes.getMockImplementation();
    noticesApi.listNotices.mockImplementation(async () => ({ data: structuredClone(made) }));
    consentApi.listPurposes.mockImplementation(async () => [structuredClone(purpose), structuredClone(MARKETING)]);
    return {
      made,
      restore() {
        noticesApi.listNotices.mockImplementation(listNoticesBefore);
        consentApi.listPurposes.mockImplementation(listPurposesBefore);
      }
    };
  }

  it('T-GEN-36 says no notice is created yet, with Generate notices (New notice stays in the header) — and no list of red rows', async () => {
    const lists = noNoticesYet();
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    const empty = document.querySelector('[data-testid="no-notices-yet"]');
    expect(empty.textContent).toContain('No notices created yet');
    expect(empty.textContent).toContain('2 purposes in Electronics market need a notice');
    const inCard = [...empty.querySelectorAll('button')].map((b) => b.textContent);
    expect(inCard).toEqual(expect.arrayContaining([expect.stringMatching(/Generate notices \(2\)/)]));
    expect(inCard).not.toContain('New notice');
    expect(empty.textContent).toMatch(/pick the languages/i);
    // The one New notice button: the page header's.
    expect([...document.querySelectorAll('button')].filter((b) => b.textContent === 'New notice')).toHaveLength(1);
    expect(document.querySelector(ROW)).toBeNull();
    expect(document.body.textContent).not.toContain('Needs design');
    lists.restore();
  });

  it('T-GEN-37 the progress carries on when the first notice turns the page into the worklist', async () => {
    const lists = noNoticesYet();
    let count = 0;
    noticesApi.generateNotice.mockImplementation(async (body) => {
      count += 1;
      const notice = {
        ...structuredClone(stored), id: `n-${count}`, code: `NTC-00${count}`, purpose_key: body.purpose_key,
        title: body.purpose_key, status: 'draft', version: 0, versions: []
      };
      lists.made.push(notice);
      return { notice, translation_failures: [], failing_checks: [] };
    });
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await click('Generate notices (2)');
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle();
    await settle();

    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(2);
    expect(document.querySelector('[data-testid="no-notices-yet"]')).toBeNull();
    const progress = document.querySelector('[data-testid="generate-progress"]')?.textContent || '';
    expect(progress).toMatch(/2 of 2 notices generated/);
    expect(progress).toMatch(/NTC-001/);
    expect(progress).toMatch(/NTC-002/);
    lists.restore();
  });

  // Performance review (2026-12-08): after each notice the page reloaded all
  // four lists (the analysis page among them) and the next notice waited for
  // that reload. Now each new notice is added to the worklist from the
  // server's answer, and the lists are reloaded once, when the run ends.
  it('T-PERF-11 Generate notices: the next notice does not wait for a reload; the new one is listed at once; one reload at the end', async () => {
    const uiApi = await import('../src/api/ui.api.js');
    const lists = noNoticesYet();
    let count = 0;
    const reloadsSeenByEachNotice = [];
    let releaseSecond;
    noticesApi.generateNotice.mockImplementation(async (body) => {
      count += 1;
      reloadsSeenByEachNotice.push(uiApi.getPage.mock.calls.length);
      const notice = {
        ...structuredClone(stored), id: `n-${count}`, code: `NTC-00${count}`, purpose_key: body.purpose_key,
        title: `Generated ${body.purpose_key}`, status: 'draft', version: 0, versions: []
      };
      lists.made.push(notice);
      const answer = { notice, translation_failures: [], failing_checks: [] };
      if (count === 2) return new Promise((resolve) => { releaseSecond = () => resolve(answer); });
      return answer;
    });
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    const reloadsBeforeRun = uiApi.getPage.mock.calls.length;

    await click('Generate notices (2)');
    await act(async () => { document.querySelector('[data-testid="alert-confirm"]').click(); });
    await settle();

    // The second notice is being written; the first is already in the worklist,
    // and nothing was reloaded in between.
    expect(noticesApi.generateNotice).toHaveBeenCalledTimes(2);
    expect(reloadsSeenByEachNotice).toEqual([reloadsBeforeRun, reloadsBeforeRun]);
    expect([...document.querySelectorAll(ROW)].map((row) => row.textContent).join(' ')).toContain('NTC-001');

    await act(async () => { releaseSecond(); });
    await settle();
    // One reload once the run is over, and both notices listed.
    expect(uiApi.getPage.mock.calls.length).toBe(reloadsBeforeRun + 1);
    const listed = [...document.querySelectorAll(ROW)].map((row) => row.textContent).join(' ');
    expect(listed).toContain('NTC-001');
    expect(listed).toContain('NTC-002');
    lists.restore();
  });

  it('T-GEN-38 a purpose without a notice offers Create notice, and no template "Generate draft notice"', async () => {
    consentApi.listPurposes.mockImplementationOnce(async () => [structuredClone(purpose), structuredClone(MARKETING)]);
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    await act(async () => { [...document.querySelectorAll(ROW)].find((r) => r.textContent.includes('Marketing emails')).click(); });
    await settle();
    expect(button('Create notice for this purpose')).toBeDefined();
    expect(button('Generate draft notice')).toBeUndefined();
  });
});

// 2026-11-16: the worklist as one list with tabs by state, a state on every
// row, and 10 rows a page.
describe('Notice worklist — tabs, states and pages', () => {
  // The state tabs are the DataTable kit's segmented views (one radio per view).
  const VIEW_LABELS = { all: 'All', needs: 'Needs a notice', draft: 'Draft', pending: 'Pending approval', approved: 'Approved', published: 'Published' };
  const tab = (key) => [...document.querySelectorAll('[role="radiogroup"][aria-label="Views"] [role="radio"]')]
    .find((item) => item.textContent.startsWith(VIEW_LABELS[key])) || null;
  const rows = () => [...document.querySelectorAll(ROW)];
  // The kit's pagination footer: "1–25 of 60", Previous page / Next page.
  const pager = () => document.querySelector('[role="navigation"][aria-label="Pagination"]');
  const pagerButton = (label) => pager().querySelector(`button[aria-label="${label}"]`);
  // KYC (published, from beforeEach) plus `count` purposes without a notice.
  function purposesWithoutNotice(count) {
    const extra = [];
    for (let i = 1; i <= count; i += 1) {
      extra.push({ id: `p-${i}`, key: `purpose_${String(i).padStart(2, '0')}`, title: `Purpose ${String(i).padStart(2, '0')}`, pii_types: ['EmailAddress'], retention_text: '1 year' });
    }
    consentApi.listPurposes.mockImplementationOnce(async () => [structuredClone(purpose), ...extra]);
  }
  async function renderPage() {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
  }

  it('T-GEN-46 tabs by state with counts replace "Needs design" / "Published — needs rework"', async () => {
    purposesWithoutNotice(2);
    await renderPage();
    expect(document.body.textContent).not.toContain('Needs design');
    expect(document.body.textContent).not.toContain('needs rework');
    expect(tab('all').textContent).toBe('All3');
    expect(tab('needs').textContent).toBe('Needs a notice2');
    expect(tab('published').textContent).toBe('Published1');
    // A state with nothing in it has no tab.
    expect(tab('draft')).toBeNull();

    await act(async () => { tab('needs').click(); });
    await settle();
    expect(rows().map((row) => row.querySelector('[data-notice-title]').textContent)).toEqual(['Purpose 01', 'Purpose 02']);
    await act(async () => { tab('published').click(); });
    await settle();
    expect(rows().map((row) => row.querySelector('[data-notice-title]').textContent)).toEqual(['KYC verification notice']);
  });

  it('T-GEN-47 every row says where it stands: Needs a notice, Draft, Published …', async () => {
    purposesWithoutNotice(1);
    await renderPage();
    const stateOf = (title) => rows().find((row) => row.textContent.includes(title)).querySelector('[data-testid="row-state"]').textContent;
    expect(stateOf('Purpose 01')).toBe('Needs a notice');
    expect(stateOf('KYC verification notice')).toBe('Published');
  });

  // Pages are the DataTable kit's since the redesign: 25 rows a page (25 / 50 / 100).
  it('T-GEN-48 ten rows a page, with Previous / Next, and back to page 1 when the tab changes', async () => {
    purposesWithoutNotice(59);                       // 60 rows in all
    await renderPage();
    expect(rows()).toHaveLength(25);
    expect(pager().textContent).toContain('1–25 of 60');
    expect(pagerButton('Previous page').disabled).toBe(true);

    await act(async () => { pagerButton('Next page').click(); });
    await settle();
    expect(pager().textContent).toContain('26–50 of 60');
    expect(rows()[0].textContent).toContain('Purpose 26');

    await act(async () => { pagerButton('Next page').click(); });
    await settle();
    expect(pager().textContent).toContain('51–60 of 60');
    expect(rows()).toHaveLength(10);
    expect(pagerButton('Next page').disabled).toBe(true);

    await act(async () => { tab('needs').click(); });
    await settle();
    expect(pager().textContent).toContain('1–25 of 59');
  });

  it('T-GEN-49 ten rows or fewer: no pager', async () => {
    purposesWithoutNotice(3);
    await renderPage();
    expect(rows()).toHaveLength(4);
    // One page only: the kit's footer counts the rows and has nowhere to go.
    expect(pager().textContent).toContain('1–4 of 4');
    expect(pagerButton('Previous page').disabled).toBe(true);
    expect(pagerButton('Next page').disabled).toBe(true);
  });
});

// 2026-11-17: the notice editor — the text being edited stands out.
describe('Notice editor — highlight', () => {
  it('T-GEN-52 the text being edited is a highlighted box', async () => {
    await openEditorFromPreview();
    const box = document.querySelector(`${SHEET} textarea`);
    expect(box.hasAttribute('data-editing-box')).toBe(true);
    expect(box.className).toContain('focus-visible:border-primary');
  });
});

// 2026-11-17: while the notices load, a skeleton laid out like the page — not
// a spinner — then the real page in the same place.
describe('Notice design — loading skeleton', () => {
  it('T-SKEL-01 a worklist and detail skeleton while loading, then the real page', async () => {
    let release;
    const listBefore = noticesApi.listNotices.getMockImplementation();
    noticesApi.listNotices.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    await act(async () => { root.render(<NoticesPage />); });
    const skeleton = document.querySelector('[data-testid="notices-skeleton"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton.getAttribute('role')).toBe('status');
    expect(skeleton.textContent).toContain('Loading notices…');
    // Shaped like the page: the worklist card, its rows, and the detail card.
    expect(skeleton.textContent).toContain('Notice worklist');
    expect(skeleton.querySelectorAll('[data-skeleton-row]').length).toBe(6);
    expect(skeleton.querySelector('[data-skeleton-detail]')).not.toBeNull();
    expect(document.body.textContent).not.toContain('Loading…');

    await act(async () => { release(await listBefore()); });
    await settle();
    expect(document.querySelector('[data-testid="notices-skeleton"]')).toBeNull();
    expect(document.querySelectorAll(ROW).length).toBeGreaterThan(0);
  });
});

// 2026-11-18: a retention is now a full sentence (the AI writes it). A long
// line in a worklist row stretched the worklist column past the screen and
// squeezed the detail panel; each column now keeps its share, and the row
// cuts the line off with "…".
describe('Notice worklist — a long retention', () => {
  it('T-GEN-57 the two columns keep their share, and the row line is cut off, not stretched', async () => {
    purpose.retention_text = 'We keep your data for as long as your account remains active, and for up to one year after your account is closed. After that, your data is deleted from our systems.';
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    // The list and the detail are the two panes of one split, each with its own share.
    const split = document.querySelector(ROW).closest('[data-layout="split"]');
    expect(split.querySelector('[data-pane="list"]')).not.toBeNull();
    expect(split.querySelector('[data-pane="detail"]')).not.toBeNull();
    const line = [...document.querySelectorAll(`${ROW} span`)].find((span) => span.textContent.includes('retention: We keep your data'));
    expect(line.className).toContain('truncate');
    expect(line.className).toContain('min-w-0');
  });
});

// 2026-11-18: Approve & publish shows a spinner while it runs, and the page
// stays in place afterwards — it used to reload into the loading skeleton.
describe('Approve & publish — feedback', () => {
  it('T-GEN-58 "Publishing…" with a spinner while it runs; the page refreshes quietly, no skeleton', async () => {
    roles = ['OrgAdmin'];
    stored.has_unpublished_changes = true;
    stored.approval = { status: 'none' };
    let finish;
    const published = noticesApi.approveAndPublishNotice.getMockImplementation();
    noticesApi.approveAndPublishNotice.mockImplementationOnce((id) => new Promise((resolve) => { finish = () => resolve(published(id)); }));
    await act(async () => { root.render(<NoticesPage />); });
    await settle();

    const step = () => [...document.querySelectorAll('button')].find((b) => /Approve & publish|Publishing…/.test(b.textContent));
    await act(async () => { step().click(); });
    expect(step().textContent).toBe('Publishing…');
    expect(step().querySelector('.animate-spin')).not.toBeNull();

    await act(async () => { finish(); });
    await settle();
    expect(document.querySelector('[data-testid="notices-skeleton"]')).toBeNull();
    expect(noticesApi.listNotices.mock.calls.length).toBeGreaterThan(1);   // it did refresh
    expect(document.body.textContent).not.toContain('Publishing…');
  });
});

// N6 (2026-12-09): every visit to Notice design started from the grey
// skeleton and waited for all four lists, even straight after leaving it.
// And an answer that came back after the person switched application could
// replace the new application's notices with the old one's.
describe('Notice design — coming back, and switching application', () => {
  const ELECTRONICS = { id: 'app-1', name: 'Electronics market' };
  const GROCERY = { id: 'app-2', name: 'Grocery' };
  const SKELETON = '[data-testid="notices-skeleton"]';
  const pageText = () => document.body.textContent;

  beforeEach(() => {
    // The application list the app shell already holds, as in the real app.
    sharedApps = { loaded: true, appList: [ELECTRONICS] };
  });
  afterEach(() => {
    sharedApps = { loaded: false, appList: [] };
  });

  it('T-PERF-18 coming back shows the last copy at once, with no skeleton; the lists refresh behind it', async () => {
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(pageText()).toContain('KYC verification notice');

    // Leave the page …
    act(() => root.unmount());
    root = createRoot(container);
    stored.title = 'KYC verification notice — renamed';
    let releaseList;
    noticesApi.listNotices.mockImplementationOnce(() => new Promise((resolve) => { releaseList = resolve; }));

    // … and come back. The notice list has not answered yet.
    await act(async () => { root.render(<NoticesPage />); });
    expect(document.querySelector(SKELETON)).toBeNull();
    expect(document.querySelectorAll(ROW).length).toBeGreaterThan(0);
    expect(pageText()).toContain('KYC verification notice');
    expect(noticesApi.listNotices).toHaveBeenCalledTimes(2);

    // The fresh answer replaces the copy.
    await act(async () => { releaseList({ data: [structuredClone(stored)] }); });
    await settle();
    expect(pageText()).toContain('KYC verification notice — renamed');
    expect(document.querySelector(SKELETON)).toBeNull();
  });

  it('T-PERF-19 a late answer for the application left behind is never shown', async () => {
    sharedApps = { loaded: true, appList: [ELECTRONICS, GROCERY] };
    let releaseElectronics;
    noticesApi.listNotices
      .mockImplementationOnce(() => new Promise((resolve) => { releaseElectronics = resolve; }))
      .mockImplementationOnce(async () => ({
        data: [{ ...structuredClone(stored), id: 'n-grocery', code: 'NTC-009', title: 'Grocery loyalty notice' }]
      }));

    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    // Switch to Grocery while Electronics market's notices are still on their way.
    sharedApps = { ...sharedApps, currentAppId: GROCERY.id };
    await act(async () => { root.render(<NoticesPage />); });
    await settle();
    expect(pageText()).toContain('Grocery loyalty notice');

    await act(async () => { releaseElectronics({ data: [structuredClone(stored)] }); });
    await settle();
    expect(pageText()).toContain('Grocery loyalty notice');
    expect(pageText()).not.toContain('KYC verification notice');
  });
});

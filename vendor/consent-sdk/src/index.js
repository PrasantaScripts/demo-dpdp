// DPDP Consent SDK — shows consent screens in a host application and saves
// the answers (specs/consent_screen_flow.md §6, PDF Flows B–D).
//
//   DpdpConsent.init({ apiKey, languages, defaultLanguage, widgetType, launcher });
//   await DpdpConsent.identify({ userId, email, name });   // after the app's own login
//   DpdpConsent.showScreen({ displayId: 'SCR-001' });      // only if show_screen is true
//   DpdpConsent.showBanner();                              // the banner, if it needs showing
//   DpdpConsent.showPreferenceCenter();                    // "My Consents" (also the launcher)
//   await DpdpConsent.hasConsent('marketing_emails');      // memory only
//   DpdpConsent.reset();                                   // on logout

import { emptyPayload, fetchScreens, fetchPolicy } from './api.js';
import { openScreen, closeAllWidgets, onOpenWidgetsChange } from './consent.js';
import { renderLauncher, LAUNCHER_POSITIONS } from './launcher.js';
import { designOf, wordsOf } from './screen.js';

// 2.1.0 — init() needs only the API key; screens and languages come from the CMP.
export { VERSION } from './version.js';
import { VERSION } from './version.js';
// Two widget types since 2026-12-22 (owner): the consent banner and the
// preference centre. The modal and the embedded form were retired; the CMP
// turned their screens into banners, keeping their SCR numbers.
const WIDGET_TYPES = ['banner', 'prefcenter'];

export class DpdpConfigError extends Error {
  constructor(problems) {
    super(`DpdpConsent: ${problems.join('; ')}`);
    this.name = 'DpdpConfigError';
    this.problems = problems;
  }
}

// Loaded with <script src="https://cmp.example/sdk/v1/consent-sdk.min.js">, the
// SDK talks to the server it came from. Read while the script runs.
const scriptOrigin = (() => {
  try {
    const src = typeof document !== 'undefined' && document.currentScript?.src;
    return src ? new URL(src).origin : null;
  } catch {
    return null;
  }
})();

let config = null;
// Set by identify(), cleared by reset(). Every async step checks it is still
// the same session, so a reply arriving after logout is thrown away.
let session = null;
// The round button that opens the preference centre (launcher.js), while
// someone is identified and the application has a preference centre.
let launcher = null;
// How many consent screens are open now (consent.js tells us), so a launcher
// drawn while one is open starts out of the way.
let openScreenCount = 0;

// The screen a person last answered on, from their current consent.
function lastAnsweredScreen(consent) {
  let latest = null;
  for (const entry of consent || []) {
    if (!entry.screen_display_id) continue;
    if (!latest || String(entry.updated_at || '') > String(latest.updated_at || '')) latest = entry;
  }
  return latest ? latest.screen_display_id : null;
}

// Which preference centre to open (2026-12-22). An application can hold
// several pairs — a banner and its preference centre, made together and
// sharing a group_id — and each pair has its own purposes and wording, so
// the one to open is the one that belongs with what this person sees:
//   1. the one named: a preference centre's display id, or its banner's;
//   2. the pair of the banner this page asked for (showScreen / showBanner);
//   3. the pair of the screen the person last answered on;
//   4. the application's first preference centre.
// A name that matches nothing opens nothing (null), rather than a guess.
function preferenceCentreFor(current, displayId) {
  const screens = current.screens || [];
  const centres = screens.filter((s) => s.widget_type === 'prefcenter');
  if (centres.length === 0) return null;

  function pairOf(id) {
    const named = screens.find((s) => s.display_id === id);
    if (!named) return null;
    if (named.widget_type === 'prefcenter') return named;
    if (!named.group_id) return null;
    return centres.find((centre) => centre.group_id === named.group_id) || null;
  }

  if (displayId) return pairOf(displayId);
  const forThisPage = current.bannerId ? pairOf(current.bannerId) : null;
  if (forThisPage) return forThisPage;
  const answeredOn = lastAnsweredScreen(current.consent);
  const forTheirAnswers = answeredOn ? pairOf(answeredOn) : null;
  return forTheirAnswers || centres[0];
}

function removeLauncher() {
  if (launcher) launcher.remove();
  launcher = null;
}

// Draws the launcher for this session, as the published preference centre
// says (its branding.launcher) and init({ launcher }) allows.
function syncLauncher(current) {
  removeLauncher();
  if (!config || config.launcher === false || session !== current) return;
  const prefcenter = preferenceCentreFor(current);
  if (!prefcenter) return;
  const fromCmp = prefcenter.branding?.launcher || {};
  if (fromCmp.show === false) return;

  const words = wordsOf(designOf(prefcenter), config.defaultLanguage || 'en');
  launcher = renderLauncher({
    position: config.launcher.position || fromCmp.position || 'bottom-right',
    label: words.manage,
    accent: prefcenter.branding?.accent_hex,
    // Worked out again on the click: the page may have shown another banner since.
    onOpen: () => { showPreferenceCenter(); }
  });
  launcher.setHidden(openScreenCount > 0);
}

// The banner this page asked for: the preference centre and the launcher
// follow its pair from now on. Remembered even when the banner had nothing
// to ask, because the page still belongs to it.
function rememberBanner(current, screen) {
  if (!screen || screen.widget_type !== 'banner' || current.bannerId === screen.display_id) return;
  current.bannerId = screen.display_id;
  if (launcher) syncLauncher(current);
}

// While a consent screen is open the launcher steps aside: it would sit on
// top of the banner, and opening a second screen from it would be confusing.
onOpenWidgetsChange((openCount) => {
  openScreenCount = openCount;
  if (launcher) launcher.setHidden(openCount > 0);
});

function validateConfig(options) {
  const problems = [];
  // The only thing the CMP cannot work out for itself. The key names the
  // tenant and the application; tenantId/applicationId are still accepted
  // (older snippets), and the server checks them against the key.
  if (typeof options.apiKey !== 'string' || options.apiKey.trim() === '') problems.push('apiKey is required');
  if (options.widgetType !== undefined && !WIDGET_TYPES.includes(options.widgetType)) {
    problems.push(`widgetType must be one of ${WIDGET_TYPES.join(', ')}`);
  }
  // launcher: false turns it off; { position } moves it; true or left out
  // follows the CMP.
  const launcher = options.launcher;
  const launcherIsObject = launcher !== null && typeof launcher === 'object' && !Array.isArray(launcher);
  if (launcher !== undefined && typeof launcher !== 'boolean' && !launcherIsObject) {
    problems.push('launcher must be false, true or { position: "bottom-right" | "bottom-left" }');
  }
  if (launcherIsObject && launcher.position !== undefined && !LAUNCHER_POSITIONS.includes(launcher.position)) {
    problems.push(`launcher.position must be one of ${LAUNCHER_POSITIONS.join(', ')}`);
  }
  if (options.languages !== undefined && (typeof options.languages !== 'object' || options.languages === null || Array.isArray(options.languages))) {
    problems.push('languages must look like { en: true, hi: true, bn: false }');
  }
  if (options.onConsentChange !== undefined && typeof options.onConsentChange !== 'function') {
    problems.push('onConsentChange must be a function');
  }

  const baseUrl = options.baseUrl || scriptOrigin;
  if (!baseUrl) {
    problems.push('baseUrl is required when the SDK is imported as a module (e.g. baseUrl: "https://cmp.example.com")');
  } else {
    let url = null;
    try {
      url = new URL(baseUrl);
    } catch {
      problems.push('baseUrl is not a valid URL');
    }
    // The API key travels in a header, so plain http is allowed only on this
    // machine (test_spec T-SDK-12).
    const isLocal = url && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url && url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocal)) {
      problems.push('baseUrl must use https (http is allowed only for localhost)');
    }
  }
  if (problems.length) throw new DpdpConfigError(problems);
}

// Start-up. Saves the settings only — no server call (PDF Flow B, step 1).
function init(options = {}) {
  validateConfig(options);
  // Left out, each of these means "whatever the CMP published".
  const listed = options.languages
    ? Object.keys({ ...options.languages, en: true }).filter((code) => ({ ...options.languages, en: true })[code] === true)
    : null;

  reset();
  config = Object.freeze({
    apiKey: options.apiKey,
    baseUrl: options.baseUrl || scriptOrigin,
    // Optional, and only ever checked against the key.
    applicationId: options.applicationId || null,
    // null = every language the screen was published in.
    languageCodes: listed ? ['en', ...listed.filter((code) => code !== 'en')] : null,
    // null = the language the visitor's browser asks for, else English.
    defaultLanguage: options.defaultLanguage || null,
    // null = every widget type; a screen is drawn as the type it says it is.
    widgetType: options.widgetType || null,
    // Called after every saved answer, with the event's detail (sdk_spec §2).
    onConsentChange: options.onConsentChange || null,
    // false: never; otherwise the CMP decides, and a position here wins.
    launcher: options.launcher === false
      ? false
      : { position: (typeof options.launcher === 'object' && options.launcher?.position) || null }
  });
}

// What the visitor's browser says they read, most wanted first, without the
// region: ["hi-IN", "en-US"] → ["hi", "en"]. Nothing to install and no prompt:
// the browser already sends it.
function browserLanguages() {
  const raw = typeof navigator === 'undefined' ? []
    : (navigator.languages?.length ? navigator.languages : [navigator.language]);
  const codes = [];
  for (const tag of raw) {
    const code = String(tag || '').toLowerCase().split('-')[0];
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes;
}

// The languages to ask for on the first call: English, plus what the browser
// reads — so most visitors never need a second call, and nobody downloads 23
// languages they will not open.
function firstLanguages() {
  if (config.languageCodes) return config.languageCodes;
  return ['en', ...browserLanguages().filter((code) => code !== 'en').slice(0, 2)];
}

function requireInit(method) {
  if (!config) throw new DpdpConfigError([`call DpdpConsent.init() before ${method}()`]);
}

const isCurrent = (which) => () => session === which;

// Loads the published screens — every type in one call, unless init() named
// one. Any failure leaves the app working with no screen and no consent,
// rather than breaking it (PDF §B.1).
async function loadScreens(current) {
  let payload;
  try {
    payload = await fetchScreens(config, current.user.external_user_id, {
      widgetType: config.widgetType || undefined,
      languages: firstLanguages()
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('[DpdpConsent] could not load consent screens — continuing without them.', error.message);
    payload = emptyPayload();
  }
  if (session !== current) return null; // logged out, or someone else logged in
  current.serverUser = payload.user;
  current.applicationName = payload.application_name;
  current.applicationId = payload.application_id || config.applicationId || '';
  current.grievance = payload.grievance_contact || null;
  current.consent = payload.current_consent;
  current.screens = payload.screens;
  current.policies = payload.policies;
  current.legitimateUses = payload.legitimate_uses;
  return payload;
}

// One language of one screen, fetched when the user picks it — instead of
// every language up front. The text is kept on the screen already held, so
// switching back to it later is instant.
async function loadLanguage(current, screen, code) {
  if (Array.isArray(screen.purpose_blocks?.[code])) return screen;
  const payload = await fetchScreens(config, current.user.external_user_id, {
    languages: ['en', code],
    screenId: screen.display_id
  });
  if (session !== current) return screen;
  const fresh = payload.screens.find((s) => s.display_id === screen.display_id);
  if (!fresh?.purpose_blocks?.[code]) return screen;
  screen.purpose_blocks[code] = fresh.purpose_blocks[code];
  screen.languages = { ...screen.languages, ...fresh.languages };
  if (fresh.name?.length) {
    const known = new Set(screen.name.map((entry) => Object.keys(entry)[0]));
    for (const entry of fresh.name) if (!known.has(Object.keys(entry)[0])) screen.name.push(entry);
  }
  if (fresh.design?.strings) screen.design.strings = { ...screen.design.strings, ...fresh.design.strings };
  return screen;
}

// After the app's own login: the one call that loads the screens, the user and
// their consent (PDF Flow B, step 2).
async function identify({ userId, email, name } = {}) {
  requireInit('identify');
  if (userId === undefined || userId === null || String(userId).trim() === '') {
    throw new DpdpConfigError(['identify() needs the logged-in user\'s userId']);
  }
  closeAllWidgets();

  const user = { external_user_id: String(userId) };
  if (email) user.email = email;
  if (name) user.name = name;
  // bannerId: the banner this page asked for (rememberBanner).
  session = { user, serverUser: null, applicationName: '', applicationId: '', grievance: null, consent: [], screens: [], bannerId: null };

  const current = session;
  const payload = await loadScreens(current);
  if (!payload) return emptyPayload();
  syncLauncher(current);
  return { user: payload.user, current_consent: [...payload.current_consent], screens: payload.screens };
}

// Shows one screen, the same way for both entry points below.
function open({ current, screen, mode, key, language, reopen }) {
  return openScreen({
    config,
    session: current,
    screen,
    mode,
    key,
    language,
    isCurrent: isCurrent(current),
    // "More information" and the uses without consent (2026-12-22).
    policies: current.policies || [],
    legitimateUses: current.legitimateUses || [],
    loadPolicy: (kind, language) => fetchPolicy(config, kind, language),
    // The user picked a language whose text is not held yet.
    loadLanguage: (code) => loadLanguage(current, screen, code),
    reload: async () => {
      await loadScreens(current);
      return session === current ? reopen() : null;
    }
  });
}

// A banner screen, shown only if the server said show_screen is true (PDF
// Flow B, step 3). Without displayId, the first screen that needs showing.
// A host that called showScreen({ displayId }) for a modal or a form keeps
// working: the CMP turned those screens into banners (2026-12-22).
async function showScreen({ displayId, language } = {}) {
  requireInit('showScreen');
  const current = session;
  if (!current) return null; // not identified: nothing to show

  // Every published screen that asks: the preference centre opens only on request.
  const screens = (current.screens || []).filter((s) => s.widget_type !== 'prefcenter');
  const screen = displayId
    ? screens.find((s) => s.display_id === displayId)
    : screens.find((s) => s.show_screen === true);
  rememberBanner(current, screen);
  if (!screen || screen.show_screen !== true) return null;

  return open({
    current,
    screen,
    mode: 'ask',
    key: `screen:${screen.display_id}`,
    language,
    reopen: () => showScreen({ displayId: screen.display_id, language })
  });
}

// The banner (sdk_spec §5 showBanner; owner, 2026-11-29): the first published
// banner screen that needs showing, as a bar at the bottom. Like showScreen,
// it shows nothing when every purpose on it is answered.
async function showBanner({ displayId, language } = {}) {
  requireInit('showBanner');
  const current = session;
  if (!current) return null;
  const banners = (current.screens || []).filter((s) => s.widget_type === 'banner');
  const screen = displayId
    ? banners.find((s) => s.display_id === displayId)
    : banners.find((s) => s.show_screen === true);
  rememberBanner(current, screen);
  if (!screen || screen.show_screen !== true) return null;
  return showScreen({ displayId: screen.display_id, language });
}

// "My Consents": every purpose, toggles set from memory, one Save (PDF Flow D).
// The launcher opens it too. Which preference centre: preferenceCentreFor().
// When init({ widgetType }) narrowed the first call, the preference centres
// are loaded the first time one is opened.
async function showPreferenceCenter({ displayId, language } = {}) {
  requireInit('showPreferenceCenter');
  const current = session;
  if (!current) return null;

  const hasCentres = (current.screens || []).some((s) => s.widget_type === 'prefcenter');
  if (!hasCentres && config.widgetType && config.widgetType !== 'prefcenter') {
    const payload = await fetchScreens(config, current.user.external_user_id, {
      widgetType: 'prefcenter', languages: firstLanguages()
    }).catch(() => emptyPayload());
    if (session !== current) return null;
    current.screens = [...current.screens, ...payload.screens];
  }
  const screen = preferenceCentreFor(current, displayId);
  if (!screen) {
    // eslint-disable-next-line no-console
    console.warn(displayId
      ? `[DpdpConsent] no published preference centre for ${displayId}.`
      : '[DpdpConsent] no published prefcenter screen for this application.');
    return null;
  }

  return open({
    current,
    screen,
    mode: 'prefcenter',
    key: 'prefcenter',
    language,
    reopen: () => showPreferenceCenter({ displayId: screen.display_id, language })
  });
}

// Before using data. Reads memory only; not logged in or no answer → false.
// When we do not know, we treat it as no.
async function hasConsent(purposeKey) {
  return session?.consent.some((e) => e.purpose_key === purposeKey && e.status === 'accepted') || false;
}

// On logout: forget the user, close anything open and take the launcher away.
function reset() {
  closeAllWidgets();
  removeLauncher();
  session = null;
}

export const DpdpConsent = Object.freeze({
  version: VERSION,
  init,
  identify,
  showScreen,
  showBanner,
  showPreferenceCenter,
  hasConsent,
  reset
});

export default DpdpConsent;

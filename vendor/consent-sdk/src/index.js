// DPDP Consent SDK — shows consent screens in a host application and saves
// the answers (specs/consent_screen_flow.md §6, PDF Flows B–D).
//
//   DpdpConsent.init({ tenantId, applicationId, apiKey, languages, defaultLanguage, widgetType });
//   await DpdpConsent.identify({ userId, email, name });   // after the app's own login
//   DpdpConsent.showScreen({ displayId: 'SCR-001' });      // only if show_screen is true
//   DpdpConsent.showBanner();                              // the banner, if it needs showing
//   DpdpConsent.showPreferenceCenter();                    // "My Consents"
//   await DpdpConsent.hasConsent('marketing_emails');      // memory only
//   DpdpConsent.reset();                                   // on logout

import { emptyPayload, fetchScreens } from './api.js';
import { openScreen, closeAllWidgets } from './consent.js';

// 2.1.0 — init() needs only the API key; screens and languages come from the CMP.
export { VERSION } from './version.js';
import { VERSION } from './version.js';
// Four widget types: the banner, removed on 2026-11-17, is back (owner, 2026-11-29).
const WIDGET_TYPES = ['modal', 'form', 'prefcenter', 'banner'];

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

function validateConfig(options) {
  const problems = [];
  // The only thing the CMP cannot work out for itself. The key names the
  // tenant and the application; tenantId/applicationId are still accepted
  // (older snippets), and the server checks them against the key.
  if (typeof options.apiKey !== 'string' || options.apiKey.trim() === '') problems.push('apiKey is required');
  if (!WIDGET_TYPES.includes(options.widgetType || 'modal')) {
    problems.push(`widgetType must be one of ${WIDGET_TYPES.join(', ')}`);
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
    onConsentChange: options.onConsentChange || null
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
  session = { user, serverUser: null, applicationName: '', applicationId: '', grievance: null, consent: [], screens: [] };

  const payload = await loadScreens(session);
  if (!payload) return emptyPayload();
  return { user: payload.user, current_consent: [...payload.current_consent], screens: payload.screens };
}

// Shows one screen, the same way for both entry points below.
function open({ current, screen, mode, key, container, language, reopen }) {
  return openScreen({
    config,
    session: current,
    screen,
    mode,
    key,
    container,
    language,
    isCurrent: isCurrent(current),
    // The user picked a language whose text is not held yet.
    loadLanguage: (code) => loadLanguage(current, screen, code),
    reload: async () => {
      await loadScreens(current);
      return session === current ? reopen() : null;
    }
  });
}

// A screen of the init() widget type, shown only if the server said
// show_screen is true (PDF Flow B, step 3). Without displayId, the first
// screen that needs showing.
async function showScreen({ displayId, container, language } = {}) {
  requireInit('showScreen');
  const current = session;
  if (!current) return null; // not identified: nothing to show

  // Every published screen, whatever its type: a screen is drawn as the type
  // it says it is, so the host app never has to name one.
  const screens = (current.screens || []).filter((s) => s.widget_type !== 'prefcenter');
  const screen = displayId
    ? screens.find((s) => s.display_id === displayId)
    : screens.find((s) => s.show_screen === true);
  if (!screen || screen.show_screen !== true) return null;

  return open({
    current,
    screen,
    mode: 'ask',
    key: `screen:${screen.display_id}`,
    container,
    language,
    reopen: () => showScreen({ displayId: screen.display_id, container, language })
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
  if (!screen || screen.show_screen !== true) return null;
  return showScreen({ displayId: screen.display_id, language });
}

// "My Consents": every purpose, toggles set from memory, one Save (PDF Flow D).
// The prefcenter screen is loaded the first time it is opened.
async function showPreferenceCenter({ container, language } = {}) {
  requireInit('showPreferenceCenter');
  const current = session;
  if (!current) return null;

  let screen = (current.screens || []).find((s) => s.widget_type === 'prefcenter');
  // init({ widgetType }) narrowed the first call — ask for the prefcenter now.
  if (!screen && config.widgetType && config.widgetType !== 'prefcenter') {
    const payload = await fetchScreens(config, current.user.external_user_id, {
      widgetType: 'prefcenter', languages: firstLanguages()
    }).catch(() => emptyPayload());
    if (session !== current) return null;
    current.screens = [...current.screens, ...payload.screens];
    screen = payload.screens[0];
  }
  if (!screen) {
    // eslint-disable-next-line no-console
    console.warn('[DpdpConsent] no published prefcenter screen for this application.');
    return null;
  }

  return open({
    current,
    screen,
    mode: 'prefcenter',
    key: 'prefcenter',
    container,
    language,
    reopen: () => showPreferenceCenter({ container, language })
  });
}

// Before using data. Reads memory only; not logged in or no answer → false.
// When we do not know, we treat it as no.
async function hasConsent(purposeKey) {
  return session?.consent.some((e) => e.purpose_key === purposeKey && e.status === 'accepted') || false;
}

// On logout: forget the user and close anything open.
function reset() {
  closeAllWidgets();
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

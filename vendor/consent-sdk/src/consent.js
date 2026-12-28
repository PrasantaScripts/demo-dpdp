// Opening a screen and saving what the user answers
// (specs/consent_screen_flow.md §4.2, PDF Flow C).

import { postConsents } from './api.js';
import { renderScreen } from './render.js';
import { designOf, wordsOf } from './screen.js';
import { VERSION } from './version.js';

// Screens on the page, by key, so the same one never opens twice.
const openWidgets = new Map();

// Told whether any screen is open, each time that changes: the launcher
// steps aside while one is (index.js).
let openCountListener = null;

export function onOpenWidgetsChange(listener) {
  openCountListener = listener;
}

function openWidgetsChanged() {
  if (openCountListener) openCountListener(openWidgets.size);
}

export function closeAllWidgets() {
  for (const widget of [...openWidgets.values()]) widget.close();
  openWidgets.clear();
  openWidgetsChanged();
}

function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// What is accepted now, for the "My Consents" toggles.
function acceptedMap(consent) {
  const accepted = {};
  for (const entry of consent) accepted[entry.purpose_key] = entry.status === 'accepted';
  return accepted;
}

// After a save the server's current_consent is the truth; purposes it leaves
// out keep their value.
function applySavedConsent(session, screen, data) {
  const saved = Array.isArray(data?.current_consent) ? data.current_consent : [];
  const byKey = new Map(session.consent.map((entry) => [entry.purpose_key, entry]));
  for (const entry of saved) {
    byKey.set(entry.purpose_key, { ...byKey.get(entry.purpose_key), ...entry, screen_version: entry.screen_version ?? screen.version });
  }
  session.consent = [...byKey.values()];
  if (data?.user) session.serverUser = data.user;
  screen.show_screen = false; // answered on the latest version
}

// Tells the host application an answer was saved (PDF Flow C, step 6): the
// `dpdpconsent:saved` event, and init({ onConsentChange }) when the host gave
// one (sdk_spec §2; owner, 2026-11-29). Both get the same detail. A host's
// callback that throws never breaks the widget.
function announce(action, screen, session, config) {
  const detail = () => ({ action, screen_display_id: screen.display_id, current_consent: session.consent.map((e) => ({ ...e })) });
  if (typeof config.onConsentChange === 'function') {
    try {
      config.onConsentChange(detail());
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[DpdpConsent] onConsentChange threw.', error);
    }
  }
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent('dpdpconsent:saved', { detail: detail() }));
}

// One Submit, Withdraw or Decline. The Idempotency-Key is kept while the same
// answer is retried, so a double click or a retry after a lost reply is saved
// once.
function makeSender({ config, session, screen, isCurrent, onStale }) {
  let lastAttempt = null;

  return async function send(action, purposes, language) {
    const body = {
      action,
      // Whatever the server told us it is; the key decides in any case.
      application_id: session.applicationId || config.applicationId || undefined,
      user: session.user,
      screen_id: screen.id,
      screen_display_id: screen.display_id,
      screen_version: screen.version,
      language,
      purposes,
      occurred_at: new Date().toISOString(),
      // Evidence: which build sent this answer.
      sdk_version: VERSION
    };
    const fingerprint = JSON.stringify([action, purposes, screen.version]);
    if (!lastAttempt || lastAttempt.fingerprint !== fingerprint) {
      lastAttempt = { fingerprint, key: newIdempotencyKey() };
    }

    const words = wordsOf(designOf(screen), language);
    let reply;
    try {
      reply = await postConsents(config, body, lastAttempt.key);
    } catch {
      return { ok: false, message: words.save_failed };
    }
    if (!isCurrent()) return { ok: false, message: words.save_failed };

    if (reply.ok) {
      lastAttempt = null;
      applySavedConsent(session, screen, reply.data);
      announce(action, screen, session, config);
      return { ok: true };
    }
    // A newer version was published while the screen was open: load it and
    // ask again, rather than saving an answer to wording that has changed.
    // Not after "Not now", though: the person just closed the popup, and it
    // must not jump back. The CMP asks again on the next visit.
    if (reply.status === 409 && reply.data?.error?.code === 'VERSION_STALE') {
      if (action !== 'decline') await onStale();
      return { ok: false, message: words.save_failed };
    }
    if (reply.status === 409 && action === 'withdraw') {
      return { ok: false, message: words.withdraw_not_allowed };
    }
    return { ok: false, message: words.save_failed };
  };
}

/**
 * Opens one screen. Resolves when it goes away: with the saved consent, or
 * null if nothing was saved.
 *
 * @param {object} options
 * @param {object} options.config       from init()
 * @param {object} options.session      the identified user's session
 * @param {object} options.screen       one entry of `screens`
 * @param {'ask'|'prefcenter'} options.mode
 * @param {string} options.key          so the same screen never opens twice
 * @param {Function} options.isCurrent  false once the user logs out
 * @param {Function} options.reload     re-fetch and re-open, after VERSION_STALE
 * @param {string} [options.language]
 */
export function openScreen({ config, session, screen, mode, key, isCurrent, reload, loadLanguage, language, policies = [], legitimateUses = [], loadPolicy }) {
  if (openWidgets.has(key)) return openWidgets.get(key).done;

  let finish;
  const done = new Promise((resolve) => { finish = resolve; });
  let savedSomething = false;
  let replaced = false;

  const send = makeSender({
    config,
    session,
    screen,
    isCurrent,
    // The replacement screen settles this promise; the old one just closes.
    onStale: async () => {
      replaced = true;
      handle.close();
      finish(reload());
    }
  });

  const handle = renderScreen({
    screen,
    applicationName: session.applicationName,
    grievance: session.grievance,
    loadLanguage,
    mode,
    language: language || config.defaultLanguage,
    accepted: acceptedMap(session.consent),
    // Read only for each purpose's status line in the preference centre.
    currentConsent: session.consent,
    policies,
    legitimateUses,
    loadPolicy,
    send: async (action, purposes, shownLanguage) => {
      const result = await send(action, purposes, shownLanguage);
      if (result.ok) savedSomething = true;
      return result;
    },
    onClose: () => {
      openWidgets.delete(key);
      openWidgetsChanged();
      if (replaced) return;
      finish(savedSomething && isCurrent() ? session.consent.map((e) => ({ ...e })) : null);
    }
  });

  openWidgets.set(key, { close: handle.close, done });
  openWidgetsChanged();
  return done;
}

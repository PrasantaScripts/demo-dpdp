// Draws one consent screen by following the design the server sent with it
// (specs/consent_screen_flow.md §3.10). The SDK knows only HOW to draw each
// block — what to draw, in what order and in what words is data. The blocks
// are drawn in purposeView.js and chromeView.js; what each button sends is in
// answers.js.
//
// Mode 'ask' (the banner): every toggle starts OFF; "I agree…", Accept all,
// Reject all and Not now each answer for every purpose on the screen.
// Mode 'prefcenter' ("My Consents"): a toggle is ON when accepted, and one
// Save sends what changed, either way (PDF Flow D, amended 2026-09-21).

import { WIDGET_CSS } from './styles.js';
import {
  designOf, wordsOf, cssVariables, placementOf,
  screenLanguages, hasLanguageText, purposeBlocks
} from './screen.js';
import { directionOf, wordLanguage } from './chromeWords.js';
import { accentVariables } from './theme.js';
import { el } from './dom.js';
import { focusSelector, restoreFocus, trapTab } from './focus.js';
import { createAnswers } from './answers.js';
import { syncPurpose } from './purposeView.js';
import { buildFooter, buildLanguages } from './chromeView.js';
import { buildFullCard } from './cardView.js';
import { buildBannerCard } from './bannerView.js';

/**
 * @param {object}   options
 * @param {object}   options.screen       one entry of `screens` from GET /sdk/v1/screens
 * @param {string}   options.applicationName  shown above the screen name
 * @param {object}   options.grievance        DPO / Grievance Officer { name, email, phone }
 * @param {'ask'|'prefcenter'} options.mode
 * @param {string}   options.language     language to show first
 * @param {object}   options.accepted     { purpose_key: true } — what is accepted now (prefcenter)
 * @param {Array}    [options.currentConsent]  current_consent entries, for each purpose's status line
 * @param {Array}    [options.policies]        the application's published documents, for "More information"
 * @param {Array}    [options.legitimateUses]  its uses without consent (S.7), listed read-only
 * @param {Function} [options.loadPolicy]      (kind, language) → Promise<{ title, body, language }>
 * @param {Function} options.send         (action, purposes, language) → Promise<{ ok, message? }>
 * @param {Function} options.onClose      called once when the widget goes away
 * @returns {{ close: Function, host: Element }}
 */
export function renderScreen({ screen, applicationName = '', grievance = null, mode, language, accepted = {}, currentConsent = [], policies = [], legitimateUses = [], loadPolicy, send, loadLanguage, onClose }) {
  const design = designOf(screen);
  const languages = screenLanguages(screen);
  const blocksFor = (code) => purposeBlocks(screen, code);
  const keys = blocksFor('en').map((b) => b.purpose_key);

  const state = {
    language: languages.includes(language) ? language : 'en',
    toggles: {},
    baseline: {},       // prefcenter: what the server holds now
    savedAt: {},        // prefcenter: when this session saved each purpose
    openNotices: {},    // which notices are open: a purpose key, or 'all' for a shared one
    busy: false,
    languageListOpen: false,
    loadingLanguage: '', // a language whose text is on its way
    message: null,      // { kind: 'error' | 'ok', text }
    confirm: null,      // { keys, from }: the withdrawal confirmation is open
    expanded: false,    // banner: Manage preferences has opened the full screen
    reader: null        // an open document: { kind, status: loading|ready|error, title, body, language }
  };
  for (const key of keys) {
    state.baseline[key] = mode === 'prefcenter' && accepted[key] === true;
    state.toggles[key] = state.baseline[key]; // 'ask': always starts OFF
  }

  const host = el('div', { 'data-dpdp-consent': screen.display_id || '' });
  const root = host.attachShadow({ mode: 'open' });
  let closed = false;

  const placement = mode === 'prefcenter' ? 'center' : placementOf(screen.widget_type);
  document.body.appendChild(host);
  // A banner is a bar until "Manage preferences" opens the full screen,
  // which is then drawn centred like the modal.
  const isBanner = placement === 'banner';
  const placementNow = () => (isBanner && state.expanded ? 'center' : placement);

  function close() {
    if (closed) return;
    closed = true;
    host.remove();
    document.removeEventListener('keydown', onKeydown);
    onClose();
  }

  const answers = createAnswers({
    state, keys, mode, design, send,
    isClosed: () => closed,
    close,
    draw: () => draw(),
    refreshFooter: () => refreshFooter(),
    sync: (key) => syncPurpose(view, key),
    focus: (selector) => root.querySelector(selector)?.focus()
  });

  // Esc closes the withdrawal confirmation (keeping consent), then an open
  // language list; otherwise only the preference centre. A first-visit
  // screen stays until it is answered (sdk_spec §5).
  function onKeydown(event) {
    if (event.key === 'Tab') trapTab(event, { root, host, placement: placementNow() });
    if (event.key !== 'Escape') return;
    if (state.confirm) {
      answers.keepConsent();
      return;
    }
    if (state.languageListOpen) {
      state.languageListOpen = false;
      draw();
      return;
    }
    // An open document goes back to the screen first.
    if (state.reader) {
      closeReader();
      return;
    }
    // A banner's full screen goes back to the bar; nothing is answered.
    if (isBanner && state.expanded && !state.busy) {
      state.expanded = false;
      draw();
      root.querySelector('[data-action="manage"]')?.focus();
      return;
    }
    if (mode === 'prefcenter' && !state.busy) close();
  }
  document.addEventListener('keydown', onKeydown);

  function manage() {
    state.expanded = true;
    draw();
    root.querySelector('.card')?.focus();
  }

  // A document from "More information", in the language being read. It is
  // fetched each time it is opened; a failure says so and Back still works.
  async function openPolicy(kind) {
    if (typeof loadPolicy !== 'function') return;
    const opening = { kind, status: 'loading', title: '', body: '', language: state.language };
    state.reader = opening;
    draw();
    root.querySelector('[data-action="close-reader"]')?.focus();
    try {
      const text = await loadPolicy(kind, state.language);
      if (closed || state.reader !== opening) return;
      state.reader = { kind, status: 'ready', title: text?.title || '', body: text?.body || '', language: text?.language || 'en' };
    } catch {
      if (closed || state.reader !== opening) return;
      state.reader = { ...opening, status: 'error' };
    }
    draw();
  }

  function closeReader() {
    const kind = state.reader?.kind;
    state.reader = null;
    draw();
    (root.querySelector(`[data-policy="${kind}"]`) || root.querySelector('.card'))?.focus();
  }

  function toggle(key, checked) {
    state.toggles[key] = checked;
    if (state.message?.kind === 'ok') state.message = null;
    syncPurpose(view, key);
    refreshFooter();
  }

  // --- the footer is redrawn on its own, as the switches move ---------------

  let footer = null;

  function refreshFooter() {
    if (closed) return;
    // The banner's bar has no footer: it is small, so it is drawn again.
    if (!footer) {
      if (isBanner && !state.expanded) draw();
      return;
    }
    // A footer button that had focus is redrawn too; give focus to its new
    // self, or to the card when it is now disabled.
    const refocus = footer.contains(root.activeElement) ? focusSelector(root) : null;
    const fresh = buildFooter(view);
    footer.replaceWith(fresh);
    footer = fresh;
    if (!refocus) return;
    const again = fresh.querySelector(refocus);
    if (again && !again.disabled) again.focus();
    else root.querySelector('.card')?.focus();
  }

  // Switching to a language already held is instant. One that is not — the
  // screen may be published in 23 — is fetched now, so the first load stays
  // small. A failure leaves the user where they were, with a note.
  async function switchLanguage(code) {
    state.languageListOpen = false;
    if (code === state.language || state.loadingLanguage) { draw(); return; }
    if (hasLanguageText(screen, code) || typeof loadLanguage !== 'function') {
      state.language = code;
      draw();
      return;
    }
    state.loadingLanguage = code;
    draw();
    try {
      await loadLanguage(code);
      if (closed) return;
      if (hasLanguageText(screen, code)) state.language = code;
      else state.message = { kind: 'error', text: wordsOf(design, state.language).language_failed };
    } catch {
      if (closed) return;
      state.message = { kind: 'error', text: wordsOf(design, state.language).language_failed };
    } finally {
      state.loadingLanguage = '';
      if (!closed) draw();
    }
  }

  const view = {
    screen, design, mode, keys, state, languages, blocksFor, applicationName, grievance,
    currentConsent: Array.isArray(currentConsent) ? currentConsent : [],
    policies: Array.isArray(policies) ? policies : [],
    legitimateUses: Array.isArray(legitimateUses) ? legitimateUses : [],
    titleId: `dpdp-title-${screen.display_id || 'screen'}`,
    purposeParts: {},
    words: () => wordsOf(design, state.language),
    // English when the design has no such word in this language.
    wordLang: (key) => wordLanguage(design, state.language, key),
    pendingChanges: answers.pendingChanges,
    on: {
      toggle,
      submit: () => (mode === 'prefcenter' ? answers.save() : answers.act()),
      acceptAll: () => answers.answerAll('accepted'),
      rejectAll: () => answers.answerAll('declined'),
      withdrawAll: answers.withdrawAll,
      keepConsent: answers.keepConsent,
      confirmWithdraw: answers.confirmWithdraw,
      decline: answers.decline,
      close: () => { if (!state.busy) close(); },
      toggleNotice: (which) => { state.openNotices[which] = !state.openNotices[which]; draw(); },
      toggleLanguageList: () => { state.languageListOpen = !state.languageListOpen; draw(); },
      manage,
      switchLanguage,
      openPolicy,
      closeReader
    }
  };

  // --- drawing --------------------------------------------------------------

  function draw() {
    if (closed) return;
    // A redraw replaces every control; the one that had focus gets it back.
    const refocus = focusSelector(root);

    // The design's block list decides what appears, and in what order; a
    // banner shows its bar until Manage preferences opens the full card.
    const languagePicker = buildLanguages(view);
    const where = placementNow();
    let card;
    if (where === 'banner') {
      footer = null;
      card = buildBannerCard(view, languagePicker);
    } else {
      ({ card, footer } = buildFullCard(view, languagePicker, where === 'center'));
    }

    const frameClass = where === 'banner' ? 'banner' : 'overlay';
    // `prefcenter` widens the card a little: it carries more per purpose. The
    // banner's Manage preferences view is drawn the same way (`expanded`).
    const wide = mode === 'prefcenter' ? ' prefcenter' : (isBanner && state.expanded ? ' expanded' : '');
    const frame = el('div', {
      className: `${frameClass}${wide}`,
      style: accentVariables(design, screen) || null
    }, [el('div', { className: 'stack' }, [card])]);
    const wrapper = el('div', { className: 'dpdp', lang: state.language, dir: directionOf(state.language), style: cssVariables(design, screen) }, [frame]);
    const children = [el('style', { text: WIDGET_CSS })];
    // The design's own CSS comes last, so it can adjust the base rules. It is
    // scoped to this shadow root and cannot reach the host page.
    if (design.css) children.push(el('style', { text: design.css }));
    children.push(wrapper);
    root.replaceChildren(...children);
    restoreFocus(root, refocus);
  }

  draw();
  root.querySelector('.card')?.focus();
  return { close, host };
}

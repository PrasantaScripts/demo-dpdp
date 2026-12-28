// Reading a screen sent by GET /sdk/v1/screens: its text, its languages and
// its design document (specs/consent_screen_flow.md §3.10, §4.1).

// The language names both SDKs show. One file, so a name never differs
// between the widget and the PHP SDK (sdk/shared/languages.json).
import LANGUAGE_NAMES from '../../shared/languages.json';

// Used only if a screen arrives without a design. The CSS carries its own
// fallback values, so only the blocks and the English words are needed here.
export const FALLBACK_DESIGN = Object.freeze({
  styles: {},
  layout: [
    { block: 'header', show_app_name: true, show_logo: true },
    { block: 'purposes', show_activity: true, show_items: true, show_notice_link: true, item_label_style: 'raw' },
    { block: 'rights' },
    { block: 'buttons' }
  ],
  strings: {
    en: {
      agree: 'I agree to the selected purposes', not_now: 'Not now',
      save: 'Save', withdraw: 'Withdraw', close: 'Close',
      view_notice: 'View notice', hide_notice: 'Hide notice',
      rights: 'Withdraw anytime (as easily as given) · Grievance Officer · Complain to DPBI',
      grievance: 'Grievance Officer',
      language: 'Language', saving: 'Saving…', saved: 'Your choices are saved.',
      save_failed: 'Could not save your choices. Please try again.',
      language_failed: 'Could not load that language. Please try again.',
      withdraw_not_allowed: 'Only consent you have given can be withdrawn.',
      // 2026-11-29: the widget's own words (widgetWords.js has every language).
      switch_on: 'On', switch_off: 'Off',
      intro: 'Nothing is switched on until you choose.',
      selected_count: '{count} of {total} selected', on_count: '{count} of {total} on',
      status_accepted: 'Consent given', status_withdrawn: 'Consent withdrawn',
      status_declined: 'Not given', status_none: 'No answer yet',
      unsaved: 'You have changes to save.',
      receipt: 'Your choices are recorded with the date and time.',
      accept_all: 'Accept all', reject_all: 'Reject all', withdraw_all: 'Withdraw all',
      manage: 'Manage preferences',
      banner_text: 'We ask before we use your personal data. Accept or reject all, or choose for each purpose.',
      retention: 'Retention period',
      confirm_title: 'Withdraw your consent?',
      confirm_body: 'Your data will no longer be used for:',
      confirm_after: 'You can give your consent again at any time.',
      confirm_withdraw: 'Withdraw consent', confirm_keep: 'Keep consent',
      // 2026-12-22: policy documents and the uses without consent.
      more_info: 'More information', back: 'Back',
      without_consent: 'Uses without consent',
      without_consent_text: 'We also use some of your data without asking, because the law allows it (DPDP Act, Section 7). There is nothing to switch on or off here.',
      allowed_by_law: 'Allowed by law',
      document_failed: 'Could not open this document. Please try again.',
      new_tab: 'opens in a new tab'
    }
  },
  css: ''
});


export function languageName(code) {
  return LANGUAGE_NAMES[code] || code.toUpperCase();
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// --- text -------------------------------------------------------------------

// `name` is a list of one-key objects: [{ en: 'Signup consent' }, { hi: '' }].
export function screenName(screen, language) {
  const names = Array.isArray(screen.name) ? screen.name : [];
  const inLanguage = names.find((entry) => entry && hasText(entry[language]));
  if (inLanguage) return inLanguage[language];
  const inEnglish = names.find((entry) => entry && hasText(entry.en));
  return inEnglish ? inEnglish.en : screen.display_id || '';
}

// Languages the user may switch between: published, and switched on.
// Every language this screen offers. `languages_available` is the CMP's own
// list — the text of most of them is fetched only if the user asks, so the
// blocks held right now are not the answer.
export function screenLanguages(screen) {
  const listed = Array.isArray(screen.languages_available) ? screen.languages_available : null;
  if (listed) return ['en', ...listed.filter((code) => code !== 'en')];

  const blocks = screen.purpose_blocks || {};
  const codes = ['en'];
  for (const code of Object.keys(blocks)) {
    const switchedOn = !screen.languages || screen.languages[code] !== false;
    if (code !== 'en' && switchedOn && Array.isArray(blocks[code])) codes.push(code);
  }
  return codes;
}

// Is this language's text here, or does it still have to be fetched?
export function hasLanguageText(screen, code) {
  return code === 'en' || Array.isArray(screen.purpose_blocks?.[code]);
}

function pickNotice(localNotice, englishNotice) {
  if (!englishNotice && !localNotice) return null;
  const base = englishNotice || localNotice;
  return {
    id: base.id,
    version: base.version,
    title: hasText(localNotice?.title) ? localNotice.title : base.title || '',
    body: hasText(localNotice?.body) ? localNotice.body : base.body || ''
  };
}

// The purpose blocks in `language`, in the English order. Translations arrive
// empty until the translator lands, so every empty field falls back to English.
export function purposeBlocks(screen, language) {
  const blocks = screen.purpose_blocks || {};
  const english = Array.isArray(blocks.en) ? blocks.en : [];
  const local = Array.isArray(blocks[language]) ? blocks[language] : [];
  const canonical = english.length ? english : local;

  return canonical.map((englishBlock) => {
    const localBlock = local.find((b) => b.purpose_key === englishBlock.purpose_key) || {};
    const field = (name) => (hasText(localBlock[name]) ? localBlock[name] : englishBlock[name] || '');
    return {
      purpose_key: englishBlock.purpose_key,
      title: field('title') || englishBlock.purpose_key,
      activity: field('activity'),
      retention_text: field('retention_text'),
      // Data items and the notice reference are the same in every language.
      items: Array.isArray(englishBlock.items) ? englishBlock.items : [],
      notice: pickNotice(localBlock.notice, englishBlock.notice)
    };
  });
}

// --- design (§3.10) ---------------------------------------------------------

// The screen's design document, never undefined.
export function designOf(screen) {
  const design = screen && typeof screen.design === 'object' ? screen.design : null;
  return design && Array.isArray(design.layout) && design.layout.length ? design : FALLBACK_DESIGN;
}

// The blocks to draw, in the order the design lists them.
export function layoutOf(design) {
  return design.layout.filter((block) => block && typeof block.block === 'string');
}

// One block's options, or null when the design leaves that block out.
export function blockOf(design, name) {
  return layoutOf(design).find((block) => block.block === name) || null;
}

// The words in `language`, with English filling anything missing.
export function wordsOf(design, language) {
  const strings = design.strings && typeof design.strings === 'object' ? design.strings : {};
  return { ...FALLBACK_DESIGN.strings.en, ...(strings.en || {}), ...(strings[language] || {}) };
}

// Style tokens as CSS variables. `branding.accent_hex` is per screen, so it
// wins over the design's accent.
export function cssVariables(design, screen) {
  const tokens = { ...(design.styles || {}) };
  const accent = screen?.branding?.accent_hex;
  if (typeof accent === 'string' && /^#[0-9a-f]{3,8}$/i.test(accent)) tokens.accent = accent;
  return Object.entries(tokens)
    .filter(([, value]) => typeof value === 'string' && !/[;{}<>]/.test(value))
    .map(([token, value]) => `--${token.replace(/_/g, '-')}: ${value}`)
    .join('; ');
}

// Where the widget sits: a banner is the bar at the bottom of the window
// (owner, 2026-11-29); the preference centre is centred over the page. Two
// widget types since 2026-12-22, so the design no longer chooses.
export function placementOf(widgetType) {
  return widgetType === 'banner' ? 'banner' : 'center';
}

// 'EmailAddress' → 'Email Address', when the design asks for spaced labels.
// S.5(1)(i): the item as the reader sees it. The CMP sends the names with the
// screen (item_labels), so "AadhaarNumber" reads as "ஆதார் எண்" in Tamil.
// Without one — English, or a language the CMP has no name for — the
// identifier is spelled as the design asks.
export function itemLabel(item, purposesBlock, screen, language) {
  const named = screen?.item_labels?.[language]?.[item];
  if (named) return named;
  const text = String(item);
  if (purposesBlock?.item_label_style !== 'spaced') return text;
  return text
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
}

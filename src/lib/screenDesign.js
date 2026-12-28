// The design of a consent screen, as DATA (consent_screen_flow.md §3.10).
//
// A design document has four parts:
//   styles  — tokens the widget turns into CSS variables (colour, radius, font…)
//   layout  — the blocks to draw, in order, each with its own options
//   strings — the words the widget itself shows, per language
//   css     — optional extra CSS, scoped to the widget's shadow root
//
// The SDK does not decide what a screen looks like; it reads this and draws
// it. The CMP's Live preview reads the same document, so the preview and the
// real screen cannot drift apart.
//
// Deliberately a list of KNOWN blocks rather than free HTML: nothing here can
// run a script, and the lint can prove that a screen still shows a toggle per
// purpose, the rights line and both buttons — the things that make consent
// valid. Unknown blocks and unknown options are dropped, so an older SDK
// simply ignores what it does not understand.
//
// `web/src/lib/screenDesign.js` mirrors this file; a parity test keeps them
// identical.

import { WIDGET_WORDS } from './widgetWords.js';

// Every block the SDK can draw, with the options it accepts and their defaults.
export const BLOCKS = Object.freeze({
  header: {
    show_app_name: true,   // the application's name above the screen name
    show_logo: true        // branding.logo_url, when the screen has one
  },
  purposes: {
    show_activity: true,        // the one-line description under the title
    show_items: true,           // the data-item chips
    show_notice_link: true,     // "View notice"
    item_label_style: 'raw'     // raw → "EmailAddress", spaced → "Email Address"
  },
  rights: {},                   // the withdrawal / grievance / DPBI line
  buttons: {}                   // agree + not now (prefcenter: save, withdraw, close)
});

// Blocks a consent screen cannot be published without. A design that leaves
// one out is refused: without them the consent is not informed or not free.
export const REQUIRED_BLOCKS = Object.freeze(['purposes', 'rights', 'buttons']);

// The look of the CMP's consent-screen mock (2026-11-13). The font is the
// CMP's own where the page has it, the system font everywhere else.
export const STYLE_TOKENS = Object.freeze({
  accent: '#e05a00',            // branding.accent_hex overrides this per screen
  surface: '#ffffff',
  text: '#1f1d1a',
  muted: '#5c5852',
  line: '#e2e0da',              // dividers between purposes, chip borders
  line_strong: '#d2cfc8',       // card border, toggle track, outlined button
  chip_background: '#f2f1ec',
  radius_card: '16px',
  radius_button: '9px',
  radius_chip: '999px',
  font: '"Plus Jakarta Sans", "IBM Plex Sans Devanagari", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
  font_size: '13px',
  width: '380px',               // the card's maximum width (preference centre: +50px)
  placement: 'center'           // center | bottom | inline
});

export const PLACEMENTS = Object.freeze(['center', 'bottom', 'inline']);
export const ITEM_LABEL_STYLES = Object.freeze(['raw', 'spaced']);

// The words the widget shows, per language (widgetWords.js). A language
// left out falls back to English.
export const STRINGS = WIDGET_WORDS;

// The look every screen gets until a tenant saves a design of its own. It is
// today's screen, exactly.
export const DEFAULT_DESIGN = Object.freeze({
  styles: { ...STYLE_TOKENS },
  layout: [
    { block: 'header', ...BLOCKS.header },
    { block: 'purposes', ...BLOCKS.purposes },
    { block: 'rights' },
    { block: 'buttons' }
  ],
  strings: STRINGS,
  css: ''
});

export const CSS_MAX_LENGTH = 4000;

// CSS that could reach outside the widget or pull in a remote file. The
// widget lives in a shadow root, so ordinary rules are already contained;
// these are the ones that are not.
const CSS_FORBIDDEN = /@import|javascript:|expression\s*\(|url\s*\(\s*['"]?\s*(?!data:image\/)/i;

function cleanStyles(styles) {
  const result = { ...STYLE_TOKENS };
  if (!styles || typeof styles !== 'object') return result;
  for (const [token, fallback] of Object.entries(STYLE_TOKENS)) {
    const value = styles[token];
    if (typeof value !== 'string' || value.trim() === '' || value.length > 120) continue;
    if (token === 'placement' && !PLACEMENTS.includes(value)) continue;
    // A token becomes a CSS value, so it may not close the declaration and
    // start something else.
    if (/[;{}<>]/.test(value)) continue;
    result[token] = value.trim();
    if (result[token] === '') result[token] = fallback;
  }
  return result;
}

function cleanBlock(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const defaults = BLOCKS[entry.block];
  if (!defaults) return null; // unknown block: dropped
  const block = { block: entry.block, ...defaults };
  for (const [option, fallback] of Object.entries(defaults)) {
    const value = entry[option];
    if (typeof fallback === 'boolean' && typeof value === 'boolean') block[option] = value;
    if (option === 'item_label_style' && ITEM_LABEL_STYLES.includes(value)) block[option] = value;
  }
  return block;
}

function cleanLayout(layout) {
  if (!Array.isArray(layout)) return DEFAULT_DESIGN.layout.map((block) => ({ ...block }));
  const blocks = [];
  for (const entry of layout) {
    const block = cleanBlock(entry);
    // One of each: a design cannot ask for two purpose lists.
    if (block && !blocks.some((b) => b.block === block.block)) blocks.push(block);
  }
  return blocks;
}

function cleanStrings(strings) {
  const result = {};
  for (const [language, words] of Object.entries(STRINGS)) result[language] = { ...words };
  if (!strings || typeof strings !== 'object') return result;
  for (const [language, words] of Object.entries(strings)) {
    if (!/^[a-z]{2,3}$/.test(language) || !words || typeof words !== 'object') continue;
    const base = result[language] || { ...STRINGS.en };
    for (const key of Object.keys(STRINGS.en)) {
      const value = words[key];
      if (typeof value === 'string' && value.trim() !== '') base[key] = value.trim().slice(0, 200);
    }
    result[language] = base;
  }
  return result;
}

function cleanCss(css) {
  if (typeof css !== 'string') return '';
  const trimmed = css.trim().slice(0, CSS_MAX_LENGTH);
  return CSS_FORBIDDEN.test(trimmed) ? '' : trimmed;
}

// Turns whatever is stored into a complete, safe design. Anything unknown,
// oversized or dangerous is dropped rather than rejected, so one bad edit in
// the database can never leave a screen unrenderable.
export function normalizeDesign(design) {
  const source = design && typeof design === 'object' ? design : {};
  return {
    styles: cleanStyles(source.styles),
    layout: cleanLayout(source.layout),
    strings: cleanStrings(source.strings),
    css: cleanCss(source.css)
  };
}

// Why a design may not be published. Empty list = fine.
export function designProblems(design) {
  const clean = normalizeDesign(design);
  const present = clean.layout.map((block) => block.block);
  const problems = REQUIRED_BLOCKS
    .filter((block) => !present.includes(block))
    .map((block) => `design is missing the "${block}" block`);
  const purposes = clean.layout.find((block) => block.block === 'purposes');
  if (purposes && purposes.show_notice_link === false) {
    problems.push('design hides the notice link, which S.5(1) requires');
  }
  return problems;
}

// The words for one language, with English filling any gap.
export function designStrings(design, language) {
  const clean = normalizeDesign(design);
  return { ...clean.strings.en, ...(clean.strings[language] || {}) };
}

// One block's options, or null when the design does not include that block.
export function blockOptions(design, name) {
  return normalizeDesign(design).layout.find((block) => block.block === name) || null;
}

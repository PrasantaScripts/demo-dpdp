// Where the widget sits (docked at the bottom, inside the page, a sheet on a
// phone) and how it adapts: Indic line heights, coarse pointers, high
// contrast, forced colours and reduced motion.

import { DIALOG_SHEET_CSS } from './styleDialog.js';

// A centred screen on a phone becomes a sheet from the bottom edge. Exported
// so the CMP's preview can show its phone frame the same way (a media query
// cannot see the frame's width). The withdrawal confirmation rises from
// the bottom edge with it.
export const SHEET_CSS = `${DIALOG_SHEET_CSS}
.overlay { align-items: flex-end; padding: 16px 0 0; }
.overlay .stack { max-width: none; }
.overlay .card { border-radius: var(--radius-card, 16px) var(--radius-card, 16px) 0 0; animation-name: dpdp-sheet; }
.overlay .foot, .bottom .foot { border-radius: 0; padding-bottom: max(20px, env(safe-area-inset-bottom)); }
.head { padding: 18px 18px 12px; }
.body { padding: 0 18px; }
.foot { margin-left: -18px; margin-right: -18px; padding-left: 18px; padding-right: 18px; }
`;

// Scripts that need taller lines than Latin: Indic, and Perso-Arabic.
const TALL_SCRIPTS = ['hi', 'bn', 'as', 'mr', 'ne', 'mai', 'kok', 'sa', 'brx', 'doi', 'gu', 'pa', 'or',
  'ta', 'te', 'kn', 'ml', 'mni', 'sat', 'ur', 'ks', 'sd'];

const TALL = `.dpdp:is(${TALL_SCRIPTS.map((code) => `:lang(${code})`).join(', ')})`;

function inTallScript(selector) {
  return `${TALL} ${selector}`.trim();
}

export const LAYOUT_CSS = `
/* Narrow card: the two answers stack, still equal. */
@container (max-width: 300px) {
  .buttons.pair { grid-template-columns: 1fr; }
  .pair .btn:first-child { border-radius: var(--radius-button, 9px) var(--radius-button, 9px) 0 0; }
  .pair .btn:last-child { border-radius: 0 0 var(--radius-button, 9px) var(--radius-button, 9px); }
  .pair .btn + .btn::before { top: 0; bottom: auto; inset-inline: 14px; width: auto; height: 1px; }
}

/* Docked at the bottom of the window: full width, the purposes side by side. */
.bottom {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147483000; max-height: 85%;
  display: flex; flex-direction: column; align-items: center;
  background: var(--surface, #fff);
  box-shadow: 0 -1px 0 rgba(24, 22, 19, 0.1), 0 -8px 24px -12px rgba(24, 22, 19, 0.22);
  animation: dpdp-dock 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.bottom .stack { max-width: 1040px; max-height: none; flex: 0 1 auto; }
.bottom .card { flex: 0 1 auto; border-radius: 0; box-shadow: none; background: transparent; animation: none; }
.bottom .foot { border-radius: 0; }
.bottom .title { font-size: 1.23em; }
@container (min-width: 720px) {
  /* Side by side, parted by vertical hairlines. */
  .bottom .list { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
  .bottom .purpose { padding: 14px 18px; }
  .bottom .purpose:first-child { padding-inline-start: 0; }
  .bottom .purpose + .purpose { border-top: 0; border-inline-start: 1px solid var(--line, #e2e0da); }
  .bottom .foot { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 400px); column-gap: 32px; align-items: center; }
  .bottom .foot > * { grid-column: 1; }
  .bottom .foot > .answers { grid-column: 2; grid-row: 1 / span 3; }
  .bottom .tally, .bottom .message { margin-bottom: 4px; }
}

/* An embedded form: part of the host's own form, so no shadow and no float. */
.inline .stack { max-width: 100%; }
.inline .card { border: 1px solid var(--line-strong, #d2cfc8); box-shadow: none; animation: none; }
.inline .head { padding: 16px 18px 6px; }
.inline .head-top { margin-bottom: 10px; }
.inline .title { font-size: 1.154em; }
.inline .body { padding: 0 18px; overflow: visible; }
.inline .list { border-bottom: 0; }
.inline .purpose { padding: 12px 0; }
.inline .foot {
  position: static; margin: 12px -18px 0; padding: 14px 18px 16px;
  border-radius: 0 0 var(--inner-radius) var(--inner-radius);
}

@media (max-width: 480px) {
${SHEET_CSS}
}

/* Devanagari, Bengali and the other tall scripts: taller lines, no tracking. */
${inTallScript('')} { line-height: 1.7; }
${inTallScript('.title')} { line-height: 1.45; letter-spacing: 0; }
${inTallScript('.name')}, ${inTallScript('.btn')}, ${inTallScript('.message')} { line-height: 1.55; }
${inTallScript('.chip')} { font-size: 11px; line-height: 20px; }

/* Fingers need bigger targets than a mouse pointer. */
@media (pointer: coarse) {
  .lang-chip { min-height: 44px; padding-left: 14px; padding-right: 14px; }
  .x { width: 44px; height: 44px; top: 10px; inset-inline-end: 10px; }
  .link, .lang-option, .not-now { min-height: 44px; }
}

@media (prefers-contrast: more) {
  /* The tokens are set on .dpdp itself, so the override goes one level in. */
  .dpdp > * { --muted: var(--text, #1f1d1a); --line: var(--line-strong, #d2cfc8); }
  .list, .purpose + .purpose, .chip { border-color: var(--text, #1f1d1a); }
}

@media (forced-colors: active) {
  .card, .lang-list { border: 1px solid CanvasText; }
  .track { border: 1px solid CanvasText; }
  .track::after { background: CanvasText; }
  .switch input:checked + .track { background: Highlight; }
  .switch input:checked + .track::after { background: Canvas; }
  .btn { border: 1px solid ButtonText; }
  .seg { background: GrayText; }
  .seg.on { background: Highlight; }
}

@keyframes dpdp-fade { from { opacity: 0; } }
@keyframes dpdp-rise { from { opacity: 0; transform: translateY(10px) scale(0.99); } }
@keyframes dpdp-sheet { from { opacity: 0; transform: translateY(32px); } }
@keyframes dpdp-dock { from { opacity: 0; transform: translateY(24px); } }
@keyframes dpdp-load { from { transform: translateX(-100%); } to { transform: translateX(320%); } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  .card[aria-busy="true"]::before { left: 34%; }
}
`;

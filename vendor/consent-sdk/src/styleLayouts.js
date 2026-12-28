// How the widget adapts: a sheet on a phone, Indic line heights, coarse
// pointers, high contrast, forced colours and reduced motion.

import { DIALOG_SHEET_CSS } from './styleDialog.js';

// A centred screen on a phone becomes a sheet from the bottom edge. Exported
// so the CMP's preview can show its phone frame the same way (a media query
// cannot see the frame's width). The withdrawal confirmation rises from
// the bottom edge with it.
export const SHEET_CSS = `${DIALOG_SHEET_CSS}
.overlay { align-items: flex-end; padding: 16px 0 0; }
.overlay .stack { max-width: none; }
.overlay .card { border-radius: var(--radius-card, 16px) var(--radius-card, 16px) 0 0; animation-name: dpdp-sheet; }
.overlay .foot { border-radius: 0; padding-bottom: max(20px, env(safe-area-inset-bottom)); }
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
  .link, .lang-option, .not-now, .btn { min-height: 44px; }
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

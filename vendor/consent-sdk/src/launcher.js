// The launcher (owner, 2026-12-22): a round button in a corner of the host
// page that opens the preference centre, so a person can change or withdraw
// their consent from any page (S.6(4): withdrawing is as easy as giving). The
// host no longer has to build a "My consents" button of its own.
//
// It lives in its own shadow root, like every widget, so the host's CSS cannot
// reach it and its CSS cannot reach the host. The CMP's Live preview draws the
// same button into its preview box (pass `container`).

import { el } from './dom.js';

export const LAUNCHER_POSITIONS = Object.freeze(['bottom-right', 'bottom-left']);

const DEFAULT_ACCENT = '#e05a00';

// A person's outline inside a shield: "your consent, protected". Drawn with
// the text colour, so it follows the accent's contrast colour.
const ICON_PATH = 'M12 2.5l7.5 3v5.6c0 4.7-3.2 8.6-7.5 10.4-4.3-1.8-7.5-5.7-7.5-10.4V5.5z'
  + 'M12 8.25a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5zM8.5 16.25c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5';

// No `:host { all: initial }`: an author rule on the host would beat the
// browser's own [hidden] rule, and setHidden() would stop working.
const LAUNCHER_CSS = `
.launcher {
  position: fixed; bottom: 20px; z-index: 2147482999;
  width: 52px; height: 52px; border-radius: 999px; border: 0; padding: 0; margin: 0;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  background: var(--accent, ${DEFAULT_ACCENT}); color: var(--on-accent, #fff);
  box-shadow: 0 1px 2px rgba(24, 22, 19, 0.18), 0 8px 24px -8px rgba(24, 22, 19, 0.45);
  transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 160ms ease;
}
.launcher[data-position="bottom-right"] { right: 20px; }
.launcher[data-position="bottom-left"] { left: 20px; }
.launcher:hover { transform: translateY(-1px); box-shadow: 0 2px 4px rgba(24, 22, 19, 0.2), 0 12px 28px -8px rgba(24, 22, 19, 0.5); }
.launcher:active { transform: scale(0.97); }
.launcher:focus-visible { outline: 3px solid var(--accent, ${DEFAULT_ACCENT}); outline-offset: 3px; }
.launcher svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
/* In a preview box rather than over a page. */
.launcher.in-box { position: absolute; bottom: 16px; }
.launcher.in-box[data-position="bottom-right"] { right: 16px; }
.launcher.in-box[data-position="bottom-left"] { left: 16px; }
@media (prefers-reduced-motion: reduce) { .launcher { transition: none; } .launcher:hover, .launcher:active { transform: none; } }
@media (forced-colors: active) { .launcher { border: 2px solid ButtonText; } }
@media print { .launcher { display: none; } }
`;

/** Black or white text, whichever reads better on the accent. */
function contrastColour(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!match) return '#fff';
  const value = parseInt(match[1], 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const share = channel / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.4 ? '#1f1d1a' : '#fff';
}

function shieldIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICON_PATH);
  svg.appendChild(path);
  return svg;
}

/**
 * Draws the launcher.
 *
 * @param {object}   options
 * @param {'bottom-right'|'bottom-left'} [options.position]
 * @param {string}   options.label      the button's accessible name and tooltip ("Manage preferences")
 * @param {string}   [options.accent]   the screen's accent colour
 * @param {Function} options.onOpen     called when it is pressed
 * @param {Element}  [options.container]  a box to draw into (the CMP's preview); else the page
 * @returns {{ host: Element, remove: Function, setHidden: (hidden: boolean) => void }}
 */
export function renderLauncher({ position = 'bottom-right', label, accent, onOpen, container }) {
  const corner = LAUNCHER_POSITIONS.includes(position) ? position : 'bottom-right';
  const colour = /^#[0-9a-f]{6}$/i.test(accent || '') ? accent : DEFAULT_ACCENT;

  const host = el('div', { 'data-dpdp-launcher': '', 'data-position': corner });
  const root = host.attachShadow({ mode: 'open' });
  const button = el('button', {
    type: 'button',
    className: container ? 'launcher in-box' : 'launcher',
    'data-position': corner,
    'aria-label': label,
    title: label,
    style: `--accent: ${colour}; --on-accent: ${contrastColour(colour)}`,
    onClick: () => onOpen()
  }, [shieldIcon()]);
  root.replaceChildren(el('style', { text: LAUNCHER_CSS }), button);
  (container || document.body).appendChild(host);

  return {
    host,
    remove: () => host.remove(),
    // `hidden` on the host takes the whole button out of the page and the tab order.
    setHidden: (hidden) => { host.hidden = Boolean(hidden); }
  };
}

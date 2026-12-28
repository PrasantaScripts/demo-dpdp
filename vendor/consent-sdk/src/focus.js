// Keyboard focus for the widget: Tab stays inside a centred screen, and focus
// survives a redraw, which replaces every control.

import { focusableIn } from './dom.js';

/**
 * Keeps Tab inside a centred screen over the page. Only when it really is
 * over the page: the CMP's preview moves it into a box on its own page.
 * From outside the stops (the card itself has focus), Tab goes to the first.
 */
export function trapTab(event, { root, host, placement }) {
  // The withdrawal confirmation keeps Tab inside itself wherever it is drawn.
  const dialog = root.querySelector('.confirm-panel');
  if (!dialog && (placement !== 'center' || host.parentNode !== document.body)) return;
  const scope = dialog || root;
  const stops = focusableIn(scope);
  if (stops.length === 0) return;
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = root.activeElement;
  const outside = !active || !stops.includes(active);
  if (event.shiftKey && (outside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

// What the focused control is (an action, a language, the notice link…), so
// its redrawn self can be found again.
const FOCUS_ATTRIBUTES = ['data-action', 'data-language', 'data-language-menu', 'data-notice', 'data-purpose'];

export function focusSelector(root) {
  const active = root.activeElement;
  if (!active) return null;
  const name = FOCUS_ATTRIBUTES.find((attribute) => active.hasAttribute(attribute));
  return name ? `[${name}="${active.getAttribute(name)}"]` : null;
}

/**
 * Focuses the control `selector` names, else the language menu,
 * else the card — never the page behind.
 */
export function restoreFocus(root, selector) {
  if (!selector) return;
  const target = root.querySelector(selector) || root.querySelector('[data-language-menu]') || root.querySelector('.card');
  if (target && !target.disabled) target.focus();
  else root.querySelector('.card')?.focus();
}

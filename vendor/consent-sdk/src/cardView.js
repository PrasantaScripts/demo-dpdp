// The full card: the design's blocks in the design's order, and the
// withdrawal confirmation over them when it is open. `view` is the screen
// being drawn (render.js).

import { el } from './dom.js';
import { layoutOf } from './screen.js';
import { buildPurposes } from './purposeView.js';
import { buildFooter, buildHeader, buildRights } from './chromeView.js';
import { buildConfirm } from './confirmView.js';
import { buildLegitimateUses, buildMoreInfo, buildReader } from './policyView.js';

/**
 * @param {object} view
 * @param {Element|null} languagePicker  the language switch, for the header
 * @param {boolean} isOverlay            centred over the page: a modal dialog
 * @returns {{ card: Element, footer: Element }}
 */
export function buildFullCard(view, languagePicker, isOverlay) {
  const { state } = view;
  const body = [];
  let head = null;
  let footer = null;
  if (state.reader) {
    // A document is open (2026-12-22): it takes the body, and the answers
    // wait until Back — nothing is answered from behind a document.
    head = layoutOf(view.design).some((entry) => entry.block === 'header')
      ? buildHeader(view, layoutOf(view.design).find((entry) => entry.block === 'header'), languagePicker)
      : null;
    body.push(buildReader(view));
  } else {
    for (const entry of layoutOf(view.design)) {
      if (entry.block === 'header') head = buildHeader(view, entry, languagePicker);
      else if (entry.block === 'purposes') {
        body.push(buildPurposes(view, entry));
        // Then what is used without consent: listed, never asked (S.7).
        body.push(buildLegitimateUses(view));
      } else if (entry.block === 'rights') {
        body.push(buildRights(view));
        body.push(buildMoreInfo(view));
      } else if (entry.block === 'buttons') { footer = buildFooter(view); body.push(footer); }
    }
    // A design without a buttons block would leave no way to answer.
    if (!footer) { footer = buildFooter(view); body.push(footer); }
  }

  // While the confirmation is open, the card behind it is inert.
  const behind = [head || languagePicker, el('div', { className: 'body' }, body.filter(Boolean))];
  if (state.confirm) {
    for (const part of behind) if (part) part.setAttribute('inert', '');
  }
  const card = el('div', {
    className: 'card',
    role: isOverlay ? 'dialog' : 'region',
    'aria-modal': isOverlay ? 'true' : null,
    'aria-labelledby': view.titleId,
    'aria-busy': state.loadingLanguage ? 'true' : null,
    tabindex: '-1'
  }, [...behind, state.confirm ? buildConfirm(view) : null]);
  return { card, footer };
}

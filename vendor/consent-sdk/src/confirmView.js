// The confirmation before a withdrawal (owner, 2026-11-29): a Save that
// withdraws anything, or Withdraw all, first asks inside the widget. It names
// the purposes, says what stops and that consent can be given again. Only
// "Withdraw consent" sends anything; "Keep consent", Esc or a click on the
// scrim leave everything as it was. `view` is the screen being drawn.

import { el } from './dom.js';

export const CONFIRM_TITLE_ID = 'dpdp-confirm-title';
const CONFIRM_BODY_ID = 'dpdp-confirm-body';

export function buildConfirm(view) {
  const words = view.words();
  const titles = view.blocksFor(view.state.language);
  const names = [];
  for (const key of view.state.confirm.keys) {
    const block = titles.find((candidate) => candidate.purpose_key === key);
    names.push(block ? block.title : key);
  }

  const panel = el('div', {
    className: 'confirm-panel',
    role: 'alertdialog',
    'aria-modal': 'true',
    'aria-labelledby': CONFIRM_TITLE_ID,
    'aria-describedby': CONFIRM_BODY_ID,
    tabindex: '-1'
  }, [
    el('h4', { className: 'confirm-title', id: CONFIRM_TITLE_ID, lang: view.wordLang('confirm_title'), text: words.confirm_title }),
    el('div', { id: CONFIRM_BODY_ID }, [
      el('p', { className: 'confirm-text', lang: view.wordLang('confirm_body'), text: words.confirm_body }),
      el('ul', { className: 'confirm-list' }, names.map((name) => el('li', { text: name }))),
      el('p', { className: 'confirm-text', lang: view.wordLang('confirm_after'), text: words.confirm_after })
    ]),
    el('div', { className: 'confirm-buttons' }, [
      el('button', {
        className: 'btn', type: 'button', 'data-action': 'keep-consent',
        lang: view.wordLang('confirm_keep'), text: words.confirm_keep,
        onClick: () => view.on.keepConsent()
      }),
      el('button', {
        className: 'btn primary', type: 'button', 'data-action': 'confirm-withdraw',
        lang: view.wordLang('confirm_withdraw'), text: words.confirm_withdraw,
        onClick: () => view.on.confirmWithdraw()
      })
    ])
  ]);

  // A click on the scrim around the panel is "Keep consent".
  return el('div', {
    className: 'confirm',
    onClick: (event) => { if (event.target === event.currentTarget) view.on.keepConsent(); }
  }, [panel]);
}

// The banner (owner, 2026-11-29): a compact bar docked at the bottom of the
// window. It says in one line what is asked, names the purposes, and offers
// Reject all and Accept all — the same equal halves as the full screen — and
// Manage preferences, which opens the full purpose view of this same screen
// (no second published screen is needed). `view` is the screen being drawn.

import { el } from './dom.js';
import { screenName } from './screen.js';
import { buildRights } from './chromeView.js';

export function buildBannerCard(view, languages) {
  const { state } = view;
  const words = view.words();
  const purposeNames = view.blocksFor(state.language).map((block) => block.title).join(' · ');

  const message = el('div', { className: 'banner-text' }, [
    el('div', { className: 'banner-top' }, [
      el('h3', { className: 'title', id: view.titleId, text: screenName(view.screen, state.language) }),
      view.applicationName ? el('span', { className: 'app', text: view.applicationName }) : null,
      languages
    ]),
    el('p', { className: 'banner-line', lang: view.wordLang('banner_text'), text: words.banner_text }),
    purposeNames ? el('p', { className: 'banner-purposes', text: purposeNames }) : null,
    buildRights(view)
  ]);

  const status = state.message
    ? el('p', { className: `message ${state.message.kind}`, role: 'status', text: state.message.text })
    : null;

  const actions = el('div', { className: 'banner-actions' }, [
    status,
    el('div', { className: 'buttons pair' }, [
      el('button', {
        className: 'btn choice', type: 'button', 'data-action': 'reject-all', lang: view.wordLang('reject_all'),
        disabled: state.busy, onClick: () => view.on.rejectAll(), text: words.reject_all
      }),
      el('button', {
        className: 'btn choice', type: 'button', 'data-action': 'accept-all', lang: view.wordLang('accept_all'),
        disabled: state.busy, onClick: () => view.on.acceptAll(), text: words.accept_all
      })
    ]),
    el('button', {
      className: 'btn manage', type: 'button', 'data-action': 'manage', lang: view.wordLang('manage'),
      disabled: state.busy, onClick: () => view.on.manage(), text: words.manage
    })
  ]);

  return el('div', {
    className: 'card banner-card',
    role: 'region',
    'aria-labelledby': view.titleId,
    tabindex: '-1'
  }, [message, actions]);
}

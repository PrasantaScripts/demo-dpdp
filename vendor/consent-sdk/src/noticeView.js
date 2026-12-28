// The notices (owner, 2026-11-29, reversing the one-box decision of
// 2026-11-17): each purpose shows its own notice behind its own View notice.
// When every purpose with a notice links the same one, it is shown once,
// under the purposes, rather than repeated on each. `view` is the screen
// being drawn (render.js); state.openNotices holds which are open.

import { el, icon } from './dom.js';

/** True when every purpose that has a notice links the same notice. */
export function sharesOneNotice(blocks) {
  const ids = new Set();
  for (const block of blocks) if (block.notice) ids.add(block.notice.id ?? block.notice.body);
  return ids.size === 1;
}

function noticeToggle(view, which, controls) {
  const words = view.words();
  const open = Boolean(view.state.openNotices[which]);
  return el('button', {
    className: 'link', type: 'button', 'aria-expanded': String(open), 'data-notice': which,
    'aria-controls': open ? controls : null,
    onClick: () => view.on.toggleNotice(which)
  }, [document.createTextNode(open ? words.hide_notice : words.view_notice), icon('chevron', 'icon chevron')]);
}

/** One purpose's own notice: the link, and the text when it is open. */
export function buildPurposeNotice(view, block) {
  const id = `dpdp-notice-${block.purpose_key}`;
  const children = [noticeToggle(view, block.purpose_key, id)];
  if (view.state.openNotices[block.purpose_key]) {
    children.push(el('div', { className: 'notice', id, tabindex: '0' }, [
      el('div', { className: 'notice-part', 'data-notice-of': block.purpose_key }, [
        el('p', { text: block.notice.body })
      ])
    ]));
  }
  return el('div', { className: 'purpose-notice' }, children);
}

/** The one notice every purpose shares, once, under the purposes. */
export function buildSharedNotice(view, blocks) {
  const first = blocks.find((block) => block.notice);
  const children = [noticeToggle(view, 'all', 'dpdp-notice')];
  if (view.state.openNotices.all) {
    children.push(el('div', { className: 'notice', id: 'dpdp-notice', tabindex: '0' }, [
      el('div', { className: 'notice-part', 'data-notice-of': 'all' }, [
        first.notice.title ? el('h4', { text: first.notice.title }) : null,
        el('p', { text: first.notice.body })
      ])
    ]));
  }
  return el('div', { className: 'notices' }, children);
}

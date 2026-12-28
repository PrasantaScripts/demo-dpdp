// The purposes block: one row per purpose with its switch, retention line and
// notice. `view` is the screen being drawn (render.js).
//
// A purpose card's state lives in data attributes, so moving a switch updates
// the card in place (syncPurpose) without redrawing the screen:
//   data-on="true|false"        the switch now
//   data-change="withdraw|give" what Save would send for it (preference centre)

import { el } from './dom.js';
import { itemLabel } from './screen.js';
import { formatDay } from './chromeWords.js';
import { buildPurposeNotice, buildSharedNotice, sharesOneNotice } from './noticeView.js';

/**
 * What the server holds for one purpose (preference centre): its status and
 * since when. A save in this session counts from the moment it succeeded.
 */
export function purposeStatus(view, key) {
  const { state } = view;
  const entry = view.currentConsent.find((candidate) => candidate.purpose_key === key) || null;
  const savedAt = state.savedAt[key] || null;
  if (state.baseline[key]) return { kind: 'accepted', at: savedAt || entry?.updated_at || null };
  if (savedAt) return { kind: 'withdrawn', at: savedAt };
  if (!entry) return { kind: 'none', at: null };
  if (entry.status === 'withdrawn') return { kind: 'withdrawn', at: entry.updated_at || null };
  return { kind: 'declined', at: entry.updated_at || null };
}

function statusText(view, key) {
  const status = purposeStatus(view, key);
  const label = view.words()[`status_${status.kind}`];
  const day = formatDay(status.at, view.state.language);
  return { kind: status.kind, text: day ? `${label} · ${day}` : label };
}

// What Save would do with this purpose: give it, withdraw it, or nothing.
function changeOf(view, key) {
  const { state } = view;
  if (view.mode !== 'prefcenter' || state.baseline[key] === state.toggles[key]) return '';
  return state.toggles[key] ? 'give' : 'withdraw';
}

/** Brings one purpose card up to date with its switch and the saved state. */
export function syncPurpose(view, key) {
  const parts = view.purposeParts[key];
  if (!parts) return;
  const change = changeOf(view, key);
  parts.card.dataset.on = String(Boolean(view.state.toggles[key]));
  parts.card.dataset.change = change;
  if (parts.status) {
    const status = statusText(view, key);
    parts.status.dataset.status = status.kind;
    parts.status.lastChild.textContent = status.text;
  }
}

function buildPurpose(view, block, options, ownNotice) {
  const key = block.purpose_key;
  const words = view.words();
  const toggle = el('input', {
    type: 'checkbox',
    role: 'switch',
    'aria-label': block.title,
    'data-purpose': key,
    onChange: (event) => view.on.toggle(key, event.target.checked)
  });
  toggle.checked = view.state.toggles[key];

  // Left column: the words, the status, the data-item chips.
  const text = [el('div', { className: 'name', text: block.title })];
  let status = null;
  if (view.mode === 'prefcenter') {
    status = el('div', { className: 'status', lang: view.wordLang('status_accepted') }, [el('span', { className: 'dot', 'aria-hidden': 'true' }), el('span')]);
    text.push(status);
  }
  if (options.show_activity !== false && block.activity) {
    text.push(el('div', { className: 'activity', text: block.activity }));
  }
  // How long the data is kept, when the purpose says (owner, 2026-11-29,
  // reversing the 2026-11-18 decision to leave it to the notice).
  if ((block.retention_text || '').trim()) {
    text.push(el('div', { className: 'retention' }, [
      el('span', { className: 'retention-label', lang: view.wordLang('retention'), text: `${words.retention}: ` }),
      el('span', { text: block.retention_text.trim() })
    ]));
  }
  if (options.show_items !== false && block.items.length) {
    text.push(el('div', { className: 'chips' },
      block.items.map((item) => el('span', { className: 'chip', text: itemLabel(item, options, view.screen, view.state.language) }))));
  }
  if (ownNotice && block.notice) text.push(buildPurposeNotice(view, block));
  // The switch says its state in words too, beside the track.
  const stateWords = el('span', { className: 'state', 'aria-hidden': 'true', lang: view.wordLang('switch_on') }, [
    el('span', { className: 'state-off', text: words.switch_off }),
    el('span', { className: 'state-on', text: words.switch_on })
  ]);
  const card = el('div', { className: 'purpose', 'data-purpose-card': key }, [
    el('div', { className: 'text' }, text),
    el('label', { className: 'switch' }, [toggle, el('span', { className: 'track' }), stateWords])
  ]);
  view.purposeParts[key] = { card, status };
  syncPurpose(view, key);
  return card;
}

// The purposes, each with its retention line and its own notice — or, when
// they all link one notice, that notice once under them (noticeView.js).
export function buildPurposes(view, options) {
  const blocks = view.blocksFor(view.state.language);
  const showNotices = options.show_notice_link !== false && blocks.some((block) => block.notice);
  const shared = showNotices && sharesOneNotice(blocks);
  view.purposeParts = {};
  const cards = blocks.map((block) => buildPurpose(view, block, options, showNotices && !shared));
  const children = [el('div', { className: 'list' }, cards)];
  if (shared) children.push(buildSharedNotice(view, blocks));
  return el('div', { className: 'purposes' }, children);
}

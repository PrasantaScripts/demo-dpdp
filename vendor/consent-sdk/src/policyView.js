// What a screen's full view shows besides its purposes (owner, 2026-12-22;
// docs/spec-deviations.md P-1..P-6):
//   - "Uses without consent": the application's legitimate uses (Section 7),
//     read-only — no switch, never sent with an answer;
//   - "More information": the application's published documents — a link to
//     the customer's own page opens in a new tab, a text written in the CMP
//     opens in the reader below;
//   - the reader: one document, fetched when it is opened, drawn as text.
// Everything from the CMP is set as text, never as HTML.

import { el } from './dom.js';
import { blockOf, itemLabel } from './screen.js';

/** A policy's title in the reader's language, else English. */
function titleIn(policy, language) {
  const titles = policy.title || {};
  if (titles[language]) return { text: titles[language], lang: language };
  return { text: titles.en || policy.kind, lang: 'en' };
}

/** "Uses without consent", or null when the application lists none. */
export function buildLegitimateUses(view) {
  const uses = view.legitimateUses || [];
  if (uses.length === 0) return null;
  const words = view.words();
  // The data items are named the way the screen names its own (spaced or raw).
  const purposesOptions = blockOf(view.design, 'purposes') || {};
  return el('section', { className: 'lawful', 'data-legitimate-uses': '', 'aria-labelledby': `${view.titleId}-lawful` }, [
    el('h3', { id: `${view.titleId}-lawful`, className: 'section-title', text: words.without_consent, lang: view.wordLang('without_consent') }),
    el('p', { className: 'lawful-text', text: words.without_consent_text, lang: view.wordLang('without_consent_text') }),
    el('ul', { className: 'lawful-list' }, uses.map((use) => el('li', { className: 'lawful-use', 'data-use': use.purpose_key }, [
      el('div', { className: 'lawful-head' }, [
        el('span', { className: 'name', text: use.title, lang: 'en' }),
        el('span', { className: 'law-badge', text: `${words.allowed_by_law} · S.${use.clause}` })
      ]),
      use.note ? el('div', { className: 'activity', text: use.note, lang: 'en' }) : null,
      use.retention_text
        ? el('div', { className: 'retention' }, [
          el('span', { className: 'retention-label', text: `${words.retention}: ` }),
          el('span', { text: use.retention_text, lang: 'en' })
        ])
        : null,
      (use.items || []).length
        ? el('div', { className: 'chips' }, use.items.map((item) => el('span', { className: 'chip', text: itemLabel(item, purposesOptions, view.screen, view.state.language) })))
        : null
    ])))
  ]);
}

/** "More information", or null when the application published no document. */
export function buildMoreInfo(view) {
  const policies = view.policies || [];
  if (policies.length === 0) return null;
  const words = view.words();
  const language = view.state.language;
  const items = policies.map((policy) => {
    const title = titleIn(policy, language);
    if (policy.source === 'link' && policy.url) {
      return el('li', {}, [el('a', {
        href: policy.url, target: '_blank', rel: 'noopener noreferrer', 'data-policy': policy.kind, lang: title.lang
      }, [
        document.createTextNode(title.text),
        el('span', { className: 'sr-only', text: ` (${words.new_tab})` })
      ])]);
    }
    return el('li', {}, [el('button', {
      type: 'button', className: 'link-button', 'data-policy': policy.kind, lang: title.lang,
      text: title.text, onClick: () => view.on.openPolicy(policy.kind)
    })]);
  });
  return el('nav', { className: 'more-info', 'data-more-info': '', 'aria-labelledby': `${view.titleId}-more` }, [
    el('h3', { id: `${view.titleId}-more`, className: 'section-title', text: words.more_info, lang: view.wordLang('more_info') }),
    el('ul', { className: 'more-info-list' }, items)
  ]);
}

// The text as the CMP's writer formats it (server/src/services/policyWriter.js,
// and the public page): blocks parted by blank lines; a block of "- " lines
// is a list; a short single line with no sentence break and no closing full stop is a heading;
// anything else is a paragraph.
function documentBlocks(text) {
  const nodes = [];
  for (const block of String(text || '').replace(/\r\n/g, '\n').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((entry) => entry.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (lines.every((entry) => entry.startsWith('- '))) {
      nodes.push(el('ul', {}, lines.map((entry) => el('li', { text: entry.slice(2) }))));
    } else if (lines.length === 1 && lines[0].length <= 80 && !/[.:;!?]$/.test(lines[0]) && !/[.!?] /.test(lines[0])) {
      nodes.push(el('h4', { text: lines[0] }));
    } else {
      const paragraph = el('p');
      lines.forEach((entry, index) => {
        if (index > 0) paragraph.appendChild(el('br'));
        paragraph.appendChild(document.createTextNode(entry));
      });
      nodes.push(paragraph);
    }
  }
  return nodes;
}

/** The open document, with Back to the screen. */
export function buildReader(view) {
  const { reader } = view.state;
  const words = view.words();
  const policy = (view.policies || []).find((entry) => entry.kind === reader.kind) || { kind: reader.kind };
  const heading = reader.title ? { text: reader.title, lang: reader.language || 'en' } : titleIn(policy, view.state.language);
  const content = [];
  if (reader.status === 'loading') content.push(el('p', { className: 'message pending', role: 'status', 'aria-busy': 'true', text: '…' }));
  if (reader.status === 'error') content.push(el('p', { className: 'message error', role: 'alert', text: words.document_failed }));
  if (reader.status === 'ready') content.push(el('div', { className: 'reader-text', lang: reader.language || 'en' }, documentBlocks(reader.body)));
  return el('section', { className: 'reader', 'data-reader': reader.kind, 'aria-labelledby': `${view.titleId}-reader` }, [
    el('button', { type: 'button', className: 'btn back', 'data-action': 'close-reader', onClick: () => view.on.closeReader() }, [
      document.createTextNode(`← ${words.back}`)
    ]),
    el('h3', { id: `${view.titleId}-reader`, className: 'reader-title', text: heading.text, lang: heading.lang }),
    ...content
  ]);
}

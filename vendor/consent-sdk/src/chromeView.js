// The parts around the purposes: the header (brand, title, languages, close),
// the rights line and the footer (the tally, messages and the buttons).
// `view` is the screen being drawn (render.js).

import { el, icon, logoUrl } from './dom.js';
import { blockOf, languageName, screenName } from './screen.js';
import { fill } from './chromeWords.js';

// A few languages are quickest as chips. A screen published in all 23 filled
// the top of the window and pushed the card out of view, so past this many
// it becomes one chip that opens the list (as the CMP's preview does).
const LANGUAGE_CHIP_LIMIT = 6;

function languageButton(view, code, className) {
  const { state } = view;
  return el('button', {
    className,
    type: 'button', 'data-language': code, 'aria-pressed': String(code === state.language),
    lang: code,
    disabled: state.loadingLanguage !== '',
    onClick: () => view.on.switchLanguage(code),
    text: code === state.loadingLanguage ? `${languageName(code)}…` : languageName(code)
  });
}

export function buildLanguages(view) {
  const { languages, state } = view;
  if (languages.length < 2) return null;
  const words = view.words();

  if (languages.length <= LANGUAGE_CHIP_LIMIT) {
    return el('div', { className: 'langs', role: 'group', 'aria-label': words.language },
      languages.map((code) => languageButton(view, code, `lang-chip${code === state.language ? ' active' : ''}`)));
  }

  const shown = state.loadingLanguage || state.language;
  return el('div', { className: 'langs', 'aria-label': words.language }, [
    el('div', { className: 'lang-menu' }, [
      el('button', {
        className: 'lang-chip active', type: 'button', 'data-language-menu': '',
        'aria-haspopup': 'listbox', 'aria-expanded': String(state.languageListOpen),
        'aria-label': words.language,
        onClick: () => view.on.toggleLanguageList()
      }, [
        document.createTextNode(`${languageName(shown)}${state.loadingLanguage ? '…' : ''}`),
        // The ▾ stays in the text for older readers of the button; the
        // drawn chevron is what shows.
        el('span', { className: 'caret', text: ' ▾' }),
        icon('chevron', 'icon chevron')
      ]),
      state.languageListOpen
        ? el('div', { className: 'lang-list', role: 'listbox', 'aria-label': words.language },
          languages.map((code) => languageButton(view, code, `lang-option${code === state.language ? ' active' : ''}`)))
        : null
    ])
  ]);
}

export function buildHeader(view, options, languages) {
  const words = view.words();
  const brand = [];
  if (options.show_logo !== false && logoUrl(view.screen)) {
    brand.push(el('img', { className: 'logo', src: logoUrl(view.screen), alt: '' }));
  }
  if (options.show_app_name !== false && view.applicationName) {
    brand.push(el('div', { className: 'app', text: view.applicationName }));
  }

  const children = [];
  if (brand.length || languages) {
    children.push(el('div', { className: 'head-top' }, [
      brand.length ? el('div', { className: 'brand' }, brand) : null,
      languages
    ]));
  }
  children.push(el('h3', { className: 'title', id: view.titleId, text: screenName(view.screen, view.state.language) }));
  // First visit: say plainly that nothing starts switched on (CTRL-001).
  if (view.mode === 'ask') {
    children.push(el('p', { className: 'intro', lang: view.wordLang('intro'), text: words.intro }));
  }
  // The preference centre's Close sits in the header's corner, so the
  // footer holds only Save. Same action, same label for screen readers.
  if (view.mode === 'prefcenter') {
    children.push(el('button', {
      className: 'x', type: 'button', 'data-action': 'close', 'aria-label': words.close,
      onClick: () => view.on.close()
    }, [icon('close')]));
  }
  return el('div', { className: 'head' }, children);
}

// S.5(1)(ii)(iii) and S.6(3): how to withdraw and complain, and who to
// contact about a grievance. The contact comes from the CMP, so correcting
// it there corrects every screen at once.
//
// One line (product owner, 2026-11-18): with a contact, the bare "Grievance
// Officer" in the rights line gives way to "Grievance Officer: name · email"
// at its end — "Withdraw anytime · Complain to DPBI · Grievance Officer: …".
export function buildRights(view) {
  const words = view.words();
  const { grievance } = view;
  const reach = [grievance?.name, grievance?.email, grievance?.phone].filter((part) => (part || '').trim()).join(' · ');
  if (!reach) {
    return el('div', { className: 'rights' }, [el('span', { text: words.rights })]);
  }
  return el('div', { className: 'rights' }, [
    el('span', { text: `${withoutOfficer(words.rights, words.grievance)} · ` }),
    el('span', { className: 'grievance', text: `${words.grievance}: ${reach}` })
  ]);
}

// The rights line without its bare mention of the officer, which the contact
// replaces. The part that reads exactly like the label goes; failing that,
// the middle of three (the built-in wording is always "withdraw · officer ·
// complain", but some languages word the officer differently from the
// label). Any other wording a design chose is kept whole.
function withoutOfficer(rights, label) {
  const parts = String(rights || '').split(' · ');
  const same = parts.findIndex((part) => part.trim() === String(label || '').trim());
  if (same >= 0) parts.splice(same, 1);
  else if (parts.length === 3) parts.splice(1, 1);
  return parts.join(' · ');
}

// How many purposes are switched on: one segment per purpose, filled when on.
function buildTally(view) {
  const { keys, state } = view;
  const onCount = keys.filter((key) => state.toggles[key]).length;
  const words = view.words();
  const template = view.mode === 'ask' ? words.selected_count : words.on_count;
  const label = fill(template, { count: onCount, total: keys.length });
  return el('div', { className: 'tally' }, [
    el('span', { className: 'segments', 'aria-hidden': 'true' },
      keys.map((key) => el('span', { className: state.toggles[key] ? 'seg on' : 'seg' }))),
    el('span', { className: 'count', lang: view.wordLang('selected_count'), text: label })
  ]);
}

function buildMessage(view) {
  const { state } = view;
  if (state.message) {
    const kind = state.message.kind;
    return el('p', { className: `message ${kind}`, role: 'status' }, [
      icon(kind === 'ok' ? 'check' : 'alert'), el('span', { text: state.message.text })
    ]);
  }
  if (state.busy) return el('p', { className: 'message busy', role: 'status', text: view.words().saving });
  if (view.mode === 'prefcenter' && view.pendingChanges().length) {
    return el('p', { className: 'message pending', role: 'status', lang: view.wordLang('unsaved') }, [
      icon('info'), el('span', { text: view.words().unsaved })
    ]);
  }
  return null;
}

export function buildFooter(view) {
  const { state } = view;
  const words = view.words();
  const parts = [buildTally(view), buildMessage(view)];

  if (view.mode === 'ask') {
    parts.push(askButtons(view));
    return el('div', { className: 'foot' }, parts);
  }

  // The preference centre: one Save for both directions — switch a purpose on
  // or off and save.
  const buttons = [el('button', {
    className: 'btn primary', type: 'button', 'data-action': 'save',
    disabled: state.busy || view.pendingChanges().length === 0, onClick: () => view.on.submit(), text: words.save
  })];
  // Withdraw all, while anything is given; it asks first, like Save.
  if (view.keys.some((key) => state.baseline[key])) {
    buttons.push(el('button', {
      className: 'btn quiet', type: 'button', 'data-action': 'withdraw-all',
      lang: view.wordLang('withdraw_all'),
      disabled: state.busy, onClick: () => view.on.withdrawAll(), text: words.withdraw_all
    }));
  }
  // Close is the header's ×; a design without a header keeps it here.
  if (!blockOf(view.design, 'header')) {
    buttons.push(el('button', {
      className: 'btn quiet', type: 'button', 'data-action': 'close',
      disabled: state.busy, onClick: () => view.on.close(), text: words.close
    }));
  }
  parts.push(el('div', { className: 'buttons' }, buttons));
  return el('div', { className: 'foot' }, parts);
}

// A first visit (owner, 2026-11-29): Reject all and Accept all as the two
// equal halves of one bar — same size, same colour, so neither answer is
// nudged — then "I agree to the selected purposes" for a partial choice, and
// "Not now", which closes and asks again next time.
function askButtons(view) {
  const { state } = view;
  const words = view.words();
  const pair = el('div', { className: 'buttons pair' }, [
    el('button', {
      className: 'btn choice', type: 'button', 'data-action': 'reject-all', lang: view.wordLang('reject_all'),
      disabled: state.busy, onClick: () => view.on.rejectAll(), text: words.reject_all
    }),
    el('button', {
      className: 'btn choice', type: 'button', 'data-action': 'accept-all', lang: view.wordLang('accept_all'),
      disabled: state.busy, onClick: () => view.on.acceptAll(), text: words.accept_all
    })
  ]);
  const selected = el('button', {
    className: 'btn selected', type: 'button', 'data-action': 'submit',
    disabled: state.busy, onClick: () => view.on.submit(), text: words.agree
  });
  const notNow = el('button', {
    className: 'not-now', type: 'button', 'data-action': 'not-now',
    disabled: state.busy, onClick: () => view.on.decline(), text: words.not_now
  });
  return el('div', { className: 'answers' }, [
    pair,
    el('div', { className: 'buttons' }, [selected]),
    el('div', { className: 'after' }, [
      notNow,
      el('p', { className: 'receipt', lang: view.wordLang('receipt'), text: words.receipt })
    ])
  ]);
}

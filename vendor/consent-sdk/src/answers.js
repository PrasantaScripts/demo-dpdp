// What each button sends, and how a save runs (consent_screen_flow.md §4.2,
// migration 017). Every answer goes through `send`, one request per change:
//
//   I agree to the selected purposes  submit: ticked accepted, the rest declined
//   Accept all / Reject all           submit: every purpose accepted / declined
//   Not now                           decline: every purpose declined; closes
//   Save (preference centre)          withdraw what was switched off, then
//                                     submit what was switched on
//   Withdraw all                      withdraw every purpose given now
//
// A Save that withdraws anything, and Withdraw all, ask first (owner,
// 2026-11-29); only "Withdraw consent" in that confirmation sends.

import { wordsOf } from './screen.js';

const answerFor = (keys, statusOf) => keys.map((key) => ({ purpose_key: key, status: statusOf(key) }));

/**
 * @param {object} context
 * @param {object}   context.state        the screen's state (render.js)
 * @param {string[]} context.keys         every purpose on the screen
 * @param {'ask'|'prefcenter'} context.mode
 * @param {object}   context.design
 * @param {Function} context.send         (action, purposes, language) → Promise<{ ok, message? }>
 * @param {Function} context.isClosed
 * @param {Function} context.close
 * @param {Function} context.draw         redraws the whole screen
 * @param {Function} context.refreshFooter
 * @param {Function} context.sync         (key) → brings one purpose up to date
 * @param {Function} context.focus        (selector) → focuses that control
 */
export function createAnswers({ state, keys, mode, design, send, isClosed, close, draw, refreshFooter, sync, focus }) {
  // Preference centre: purposes switched ON (were off) / OFF (were on).
  const turnedOn = () => keys.filter((key) => !state.baseline[key] && state.toggles[key]);
  const turnedOff = () => keys.filter((key) => state.baseline[key] && !state.toggles[key]);

  // A purpose turned OFF is sent as a withdrawal, so the audit trail says
  // "withdrawn" rather than merely "updated". Withdrawals go first, so
  // consent is taken back even if the second call fails.
  function pendingChanges() {
    const changes = [];
    const off = turnedOff();
    const on = turnedOn();
    if (off.length) changes.push({ action: 'withdraw', purposes: answerFor(off, () => 'withdrawn') });
    if (on.length) changes.push({ action: 'submit', purposes: answerFor(on, () => 'accepted') });
    return changes;
  }

  // Sends each change in turn. Each saved part takes its new value, so a
  // failure half-way still leaves the screen honest about what is stored.
  async function run(changes) {
    if (changes.length === 0) return;
    state.busy = true;
    state.message = null;
    refreshFooter();

    for (const change of changes) {
      // eslint-disable-next-line no-await-in-loop
      const result = await send(change.action, change.purposes, state.language);
      if (isClosed()) return;
      if (!result.ok) {
        state.busy = false;
        state.message = { kind: 'error', text: result.message };
        refreshFooter();
        return;
      }
      const savedAt = new Date().toISOString();
      for (const purpose of change.purposes) {
        state.baseline[purpose.purpose_key] = purpose.status === 'accepted';
        state.savedAt[purpose.purpose_key] = savedAt;
        sync(purpose.purpose_key);
      }
    }
    state.busy = false;

    if (mode === 'ask') {
      close();
      return;
    }
    // The preference centre stays open, showing what is now stored.
    state.message = { kind: 'ok', text: wordsOf(design, state.language).saved };
    refreshFooter();
  }

  // "I agree…" on a first visit, or a Save that withdraws nothing.
  function act() {
    if (mode === 'ask') {
      return run([{ action: 'submit', purposes: answerFor(keys, (key) => (state.toggles[key] ? 'accepted' : 'declined')) }]);
    }
    return run(pendingChanges());
  }

  // Accept all / Reject all: the switches show the answer while it is saved.
  function answerAll(status) {
    if (state.busy) return;
    for (const key of keys) {
      state.toggles[key] = status === 'accepted';
      sync(key);
    }
    run([{ action: 'submit', purposes: answerFor(keys, () => status) }]);
  }

  // "Not now": the person closed the popup without answering, which is
  // recorded as declined for every purpose on it (migration 017). The popup
  // goes away at once and the save happens behind it; if the save fails, the
  // CMP simply asks again next time. Only the person's own click does this —
  // a close by the host (logout, a new identify) records nothing.
  function decline() {
    if (isClosed() || state.busy) return;
    close();
    Promise.resolve(send('decline', answerFor(keys, () => 'declined'), state.language)).catch(() => {});
  }

  // --- the withdrawal confirmation --------------------------------------

  // `from` is the button that opened it, so focus goes back there.
  function openConfirm(keysToWithdraw, from) {
    state.confirm = { keys: keysToWithdraw, from };
    state.message = null;
    draw();
    focus('.confirm-panel');
  }

  function save() {
    if (state.busy) return;
    const withdrawing = turnedOff();
    if (withdrawing.length) openConfirm(withdrawing, 'save');
    else act();
  }

  function withdrawAll() {
    if (state.busy) return;
    const given = keys.filter((key) => state.baseline[key]);
    if (given.length) openConfirm(given, 'withdraw-all');
  }

  function keepConsent() {
    if (!state.confirm) return;
    const from = state.confirm.from;
    state.confirm = null;
    draw();
    focus(`[data-action="${from}"]`);
  }

  function confirmWithdraw() {
    if (!state.confirm) return;
    const { keys: withdrawing, from } = state.confirm;
    state.confirm = null;
    if (from === 'withdraw-all') {
      for (const key of withdrawing) state.toggles[key] = false;
    }
    draw();
    focus('[data-action="save"]');
    if (from === 'withdraw-all') run([{ action: 'withdraw', purposes: answerFor(withdrawing, () => 'withdrawn') }]);
    else act();
  }

  return { pendingChanges, act, save, answerAll, decline, withdrawAll, keepConsent, confirmWithdraw };
}

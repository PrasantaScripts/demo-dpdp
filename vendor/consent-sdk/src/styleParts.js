// The purposes, the switch, the notice, the rights line and the footer.
//
// The signature of the widget is the footer's balanced choice: "Reject all" and
// "Accept all" are one bar split in two equal halves, same size, same colour —
// no answer is nudged (DPDP: free consent, no dark patterns). Above it, a
// tally with one segment per purpose fills as purposes are switched on, and
// each switched-on purpose lights up the data it shares.

export const PARTS_CSS = `
/* One purpose per row, between hairlines: its words, status and data on the
   left, its switch on the right. Rows, not boxes: a card holds no cards. */
.list { display: grid; border-top: 1px solid var(--line, #e2e0da); border-bottom: 1px solid var(--line, #e2e0da); }
.purpose {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 16px; align-items: start;
  padding: 14px 0;
}
.purpose + .purpose { border-top: 1px solid var(--line, #e2e0da); }
.text { min-width: 0; }
.name { font-weight: 600; font-size: 1.077em; line-height: 1.35; color: var(--text, #1f1d1a); text-wrap: pretty; }
.activity { margin-top: 3px; color: var(--muted, #5c5852); text-wrap: pretty; }
/* Compact data-item chips (2026-11-17): many items wrap in a short block. */
.chips { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 8px; }
.chip {
  display: inline-block; padding: 0 6px; border-radius: var(--radius-chip, 999px);
  border: 1px solid var(--line, #e2e0da); background: var(--chip-background, #f2f1ec);
  color: var(--muted, #5c5852); font-size: 10px; line-height: 16px; white-space: nowrap;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out;
}
/* The data a switched-on purpose shares lights up in the brand colour. */
.purpose[data-on="true"] .chip {
  background: var(--accent-soft, #f2f1ec); border-color: var(--accent-line, #d2cfc8); color: var(--accent-ink, #1f1d1a);
}

/* Preference centre: what is held now, and what Save would withdraw. */
.status { display: flex; align-items: flex-start; gap: 6px; margin-top: 3px; font-size: 12px; color: var(--muted, #5c5852); }
.status .dot { width: 7px; height: 7px; flex: none; margin-top: 0.5em; border-radius: 50%; border: 1.5px solid currentColor; }
.status[data-status="accepted"] { color: var(--ok); }
.status[data-status="accepted"] .dot { background: currentColor; }

/* The switch: an outlined track when off, filled with the accent when on,
   and its state in words beside it. The whole label is the target (44px). */
.switch {
  position: relative; display: inline-flex; align-items: center; gap: 8px; flex: none;
  min-height: 44px; margin: -11px -4px -11px 0; padding: 0 4px; cursor: pointer;
}
.switch input { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.track {
  position: relative; width: 40px; height: 24px; flex: none; border-radius: 999px;
  background: var(--chip-background, #f2f1ec); box-shadow: inset 0 0 0 1.5px var(--muted, #5c5852);
  transition: background-color 160ms ease-out, box-shadow 160ms ease-out;
}
.track::after {
  content: ""; position: absolute; top: 7px; left: 7px; width: 10px; height: 10px; border-radius: 50%;
  background: var(--muted, #5c5852);
  transition: transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1), width 180ms, height 180ms, top 180ms, left 180ms, background-color 160ms;
}
.switch:hover input:not(:checked) + .track { box-shadow: inset 0 0 0 1.5px var(--text, #1f1d1a); }
.switch input:checked + .track { background: var(--accent, #e05a00); box-shadow: none; }
.switch input:checked + .track::after {
  top: 3px; left: 3px; width: 18px; height: 18px; transform: translateX(16px);
  background: var(--accent-thumb, #fff); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
}
/* Right to left (Urdu, Kashmiri): the thumb starts on the right and moves left. */
.dpdp[dir="rtl"] .track::after { left: auto; right: 7px; }
.dpdp[dir="rtl"] .switch input:checked + .track::after { left: auto; right: 3px; transform: translateX(-16px); }
.switch input:focus-visible { outline: 2px solid var(--accent-ink, #1f1d1a); outline-offset: 2px; }
.switch input:focus-visible + .track { outline: 2px solid var(--accent-ink, #1f1d1a); outline-offset: 2px; }
.state { order: -1; min-width: 2.4em; text-align: end; font-size: 12px; color: var(--muted, #5c5852); }
.state-on { display: none; }
.switch input:checked ~ .state .state-off { display: none; }
.switch input:checked ~ .state .state-on { display: inline; color: var(--accent-ink, #1f1d1a); font-weight: 600; }

/* How long the data is kept: one quiet line under the description. */
.retention { margin-top: 4px; font-size: 12px; color: var(--muted, #5c5852); text-wrap: pretty; }
.retention-label { font-weight: 600; }

/* Each purpose's own notice, or the one they all share under the list. */
.purpose-notice { margin-top: 4px; }
.notices { margin-top: 10px; }
.link {
  display: inline-flex; align-items: center; gap: 4px; min-height: 32px; padding: 0;
  border: 0; background: none; cursor: pointer; font: inherit; font-weight: 600;
  color: var(--accent-ink, #1f1d1a); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px;
}
.link:hover { text-decoration-thickness: 2px; }
.link .chevron { transition: transform 160ms ease-out; }
.link[aria-expanded="true"] .chevron { transform: rotate(180deg); }
.notice {
  margin-top: 4px; padding: 12px 14px; max-height: 220px; overflow: auto; outline: none;
  border-radius: var(--inner-radius); background: var(--chip-background, #f2f1ec);
}
.notice-part + .notice-part { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line, #e2e0da); }
.notice h4 { margin: 0 0 4px; font-size: 1em; font-weight: 600; }
.notice p { margin: 0; white-space: pre-line; color: var(--muted, #5c5852); text-wrap: pretty; }

/* The rights line: fine print under the purposes. */
.rights { margin-top: 14px; font-size: 12px; line-height: 1.55; color: var(--muted, #5c5852); text-wrap: pretty; }
.grievance { color: var(--text, #1f1d1a); }

/* The footer stays in view while the purposes scroll. */
.foot {
  position: sticky; bottom: 0; z-index: 2; margin: 16px -22px 0; padding: 14px 22px 20px;
  background: var(--surface, #fff); border-top: 1px solid var(--line, #e2e0da);
  border-radius: 0 0 var(--radius-card, 16px) var(--radius-card, 16px);
}
.tally { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; font-size: 12px; color: var(--muted, #5c5852); font-variant-numeric: tabular-nums; }
.segments { display: flex; flex-wrap: wrap; gap: 3px; }
.seg { width: 16px; height: 6px; border-radius: 1px; background: var(--line-strong, #d2cfc8); transition: background-color 160ms ease-out; }
.seg.on { background: var(--accent, #e05a00); }
.message { display: flex; align-items: flex-start; gap: 8px; margin: 0 0 12px; font-size: 12.5px; line-height: 1.45; color: var(--muted, #5c5852); }
.message .icon { margin-top: 1px; }
.message.error { color: var(--bad); }
.message.ok { color: var(--ok); }
.message.pending { color: var(--text, #1f1d1a); }
.buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.btn {
  flex: 1 1 auto; min-height: 38px; padding: 8px 14px; cursor: pointer;
  font: inherit; font-size: 0.96em; font-weight: 600; line-height: 1.3;
  border: 1px solid var(--line-strong, #d2cfc8); border-radius: var(--radius-button, 9px);
  background: var(--surface, #fff); color: var(--text, #1f1d1a);
  transition: box-shadow 140ms ease-out, background-color 140ms ease-out;
}
.btn.primary, .btn.choice { border-color: transparent; background: var(--accent, #e05a00); color: var(--on-accent, #fff); }
/* Hover darkens any brand colour by the same amount. */
.btn:hover:not(:disabled) { box-shadow: inset 0 0 0 100vmax rgba(0, 0, 0, 0.08); }
.btn:active:not(:disabled) { box-shadow: inset 0 0 0 100vmax rgba(0, 0, 0, 0.14); }
.btn:disabled {
  cursor: not-allowed; border-color: var(--line, #e2e0da);
  background: var(--chip-background, #f2f1ec); color: var(--muted, #5c5852);
}
.btn.quiet { flex: 0 0 auto; }
/* The balanced choice: two equal halves of one bar, parted by a short rule
   drawn in the label colour. */
.buttons.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.pair .btn { position: relative; border-radius: 0; padding-left: 12px; padding-right: 12px; }
.pair .btn:first-child { border-start-start-radius: var(--radius-button, 9px); border-end-start-radius: var(--radius-button, 9px); }
.pair .btn:last-child { border-start-end-radius: var(--radius-button, 9px); border-end-end-radius: var(--radius-button, 9px); }
.pair .btn + .btn::before {
  content: ""; position: absolute; inset-inline-start: 0; top: 12px; bottom: 12px; width: 1px;
  background: currentColor; opacity: 0.35;
}
/* Under the bar: the partial choice, outlined, then Not now and the receipt. */
.answers > .buttons:not(.pair) { margin-top: 8px; }
.btn.selected { width: 100%; }
.after { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin-top: 6px; }
.not-now {
  min-height: 36px; padding: 0 2px; border: 0; background: none; cursor: pointer;
  font: inherit; font-weight: 600; color: var(--muted, #5c5852);
  text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px;
}
.not-now:hover:not(:disabled) { color: var(--text, #1f1d1a); }
.not-now:disabled { cursor: not-allowed; opacity: 0.6; }
.receipt { margin: 0; font-size: 12px; color: var(--muted, #5c5852); }

.btn:focus-visible, .x:focus-visible, .lang-chip:focus-visible, .lang-option:focus-visible,
.link:focus-visible, .notice:focus-visible, .not-now:focus-visible {
  outline: 2px solid var(--accent-ink, #1f1d1a); outline-offset: 2px;
}
.pair .btn:focus-visible { position: relative; z-index: 1; }

/* 2026-12-22: the uses without consent, "More information" and the reader. */
.section-title { margin: 18px 0 6px; font-size: 12px; font-weight: 650; letter-spacing: 0.02em; color: var(--muted, #5c5852); text-transform: uppercase; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
/* Read-only: no switch, a quieter panel, so it never reads as a choice. */
.lawful-text { margin: 0 0 8px; font-size: 12.5px; line-height: 1.5; color: var(--muted, #5c5852); text-wrap: pretty; }
.lawful-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.lawful-use { padding: 10px 12px; border-radius: var(--inner-radius); background: var(--chip-background, #f2f1ec); }
.lawful-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; }
.law-badge { font-size: 11px; font-weight: 600; color: var(--muted, #5c5852); white-space: nowrap; }
.more-info-list { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 0; padding: 0; list-style: none; }
.more-info a, .link-button {
  display: inline-flex; align-items: center; min-height: 32px; padding: 0; border: 0; background: none; cursor: pointer;
  font: inherit; font-size: 13px; font-weight: 600; color: var(--accent-ink, #1f1d1a);
  text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px;
}
.more-info a:hover, .link-button:hover { text-decoration-thickness: 2px; }
.more-info a:focus-visible, .link-button:focus-visible { outline: 2px solid var(--accent-ink, #1f1d1a); outline-offset: 2px; }
.reader { padding: 6px 0 18px; }
.reader .back { flex: none; min-height: 36px; padding: 6px 12px; font-size: 13px; }
.reader-title { margin: 14px 0 8px; font-size: 1.23em; line-height: 1.3; color: var(--text, #1f1d1a); }
.reader-text { font-size: 13.5px; line-height: 1.6; color: var(--text, #1f1d1a); }
.reader-text h4 { margin: 16px 0 4px; font-size: 1em; }
.reader-text p { margin: 0 0 10px; text-wrap: pretty; }
.reader-text ul { margin: 0 0 10px; padding-inline-start: 20px; }
`;

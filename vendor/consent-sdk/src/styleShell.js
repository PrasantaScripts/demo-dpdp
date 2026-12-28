// The widget's frame: type, the card, the header and the language switch.
//
// Every value that decides how a screen looks is a CSS variable set from the
// design document (§3.10) — the values after each comma are only fallbacks.
// Derived accent colours (--on-accent, --accent-ink, --accent-soft,
// --accent-line) come from theme.js, which makes any brand colour legible.

// Scripts the customer's font may not cover: these system faces carry
// Devanagari and Bengali on Windows, Android, macOS and iOS, so a हिन्दी or
// বাংলা screen never falls back to boxes. Nothing is downloaded.
export const INDIC_FALLBACK_FONTS = '"Nirmala UI", "Noto Sans Devanagari", "Noto Sans Bengali", "Kohinoor Devanagari", "Kohinoor Bangla", "Devanagari Sangam MN", "Bangla Sangam MN", sans-serif';

export const SHELL_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.dpdp {
  --inner-radius: max(0px, calc(var(--radius-card, 16px) - 8px));
  --ok: #1f6b46;
  --bad: #b42318;
  font-family: var(--font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif), ${INDIC_FALLBACK_FONTS};
  font-size: var(--font-size, 13px);
  line-height: 1.5;
  color: var(--text, #1f1d1a);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.dpdp ::selection { background: var(--accent-soft, #f2f1ec); color: var(--text, #1f1d1a); }
.icon {
  width: 16px; height: 16px; flex: none;
  fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round;
}

/* Over the page, centred, behind a scrim. */
.overlay {
  position: fixed; inset: 0; z-index: 2147483000;
  display: flex; align-items: center; justify-content: center;
  padding: 24px 16px;
  background: rgba(24, 22, 19, 0.46);
  animation: dpdp-fade 160ms ease-out both;
}
.stack {
  width: 100%; max-width: var(--width, 400px); max-height: 100%;
  display: flex; flex-direction: column; min-height: 0;
  container-type: inline-size;
}
/* The preference centre (2026-12-22): a wider panel, like the CMPs people
   know, so each purpose reads on one line with its switch beside it. */
.prefcenter .stack, .expanded .stack { max-width: calc(var(--width, 400px) + 240px); }
.card {
  position: relative; display: flex; flex-direction: column; min-height: 0; max-height: 100%;
  background: var(--surface, #fff); color: var(--text, #1f1d1a);
  border-radius: var(--radius-card, 16px);
  /* Clips the body's scrollbar to the rounded corners: on a short window
     the footer scrolls with the body, so the bar reaches the bottom corner. */
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(24, 22, 19, 0.08), 0 24px 56px -12px rgba(24, 22, 19, 0.34);
  outline: none;
  animation: dpdp-rise 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

/* Loading another language: a thin bar runs along the top of the card. */
.card[aria-busy="true"]::before {
  content: ""; position: absolute; top: 0; left: 0; width: 32%; height: 2px;
  background: var(--accent, #e05a00); border-radius: 2px;
  animation: dpdp-load 900ms cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
.card[aria-busy="true"] .body { opacity: 0.55; transition: opacity 120ms; }

/* The header: who is asking, then what. */
.head { position: relative; padding: 20px 22px 14px; flex: none; }
.prefcenter .head { padding-inline-end: 60px; border-bottom: 1px solid var(--line, #e2e0da); }
/* Its header has a divider of its own, so the list needs no top line, and the
   purposes get a little more room as they scroll under the header. */
.expanded .head { border-bottom: 1px solid var(--line, #e2e0da); }
.prefcenter .list, .expanded .list { border-top: 0; }
.prefcenter .body, .expanded .body { padding-top: 6px; }
.prefcenter .purpose, .expanded .purpose { padding: 16px 0; }
/* Brand left, languages right; when they do not fit on one line the
   languages go up to their own line and the brand stays above the title. */
.head-top { display: flex; flex-wrap: wrap-reverse; align-items: center; gap: 10px 12px; margin-bottom: 14px; }
.brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1 1 auto; }
.logo { display: block; height: 24px; width: auto; max-width: 120px; object-fit: contain; }
.app { font-size: 12.5px; font-weight: 600; color: var(--text, #1f1d1a); overflow-wrap: anywhere; }
.logo + .app { padding-inline-start: 10px; border-inline-start: 1px solid var(--line, #e2e0da); color: var(--muted, #5c5852); font-weight: 500; }
.title {
  margin: 0; font-size: 1.385em; line-height: 1.3; font-weight: 650; letter-spacing: -0.012em;
  color: var(--text, #1f1d1a); text-wrap: balance;
}
.intro { margin: 6px 0 0; color: var(--muted, #5c5852); text-wrap: pretty; }
.x {
  position: absolute; top: 14px; inset-inline-end: 14px; width: 36px; height: 36px; padding: 0;
  display: grid; place-items: center; border: 0; border-radius: var(--radius-button, 9px);
  background: transparent; color: var(--muted, #5c5852); cursor: pointer;
}
.x .icon { width: 18px; height: 18px; }
.x:hover { background: var(--chip-background, #f2f1ec); color: var(--text, #1f1d1a); }

/* Languages: a small segmented switch at the top right. */
.langs {
  display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; margin-inline-start: auto;
  border-radius: calc(var(--radius-button, 9px) + 2px); background: var(--chip-background, #f2f1ec);
}
.card > .langs { align-self: flex-end; margin: 16px 18px 0; }
.lang-chip {
  display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 3px 10px;
  border: 0; border-radius: var(--radius-button, 9px); background: transparent; cursor: pointer;
  color: var(--muted, #5c5852); font: inherit; font-size: 12px; line-height: 1.4;
}
.lang-chip:hover { color: var(--text, #1f1d1a); }
.lang-chip.active {
  background: var(--surface, #fff); color: var(--text, #1f1d1a); font-weight: 600;
  box-shadow: 0 1px 2px rgba(24, 22, 19, 0.14);
}
.lang-chip:disabled { cursor: progress; }
.caret { font-size: 0; }
.lang-chip .chevron { width: 14px; height: 14px; }
.lang-menu { position: relative; }
.lang-list {
  position: absolute; z-index: 5; top: calc(100% + 6px); inset-inline-end: 0;
  width: 220px; max-height: 280px; overflow: auto; padding: 4px;
  background: var(--surface, #fff); border-radius: var(--inner-radius);
  box-shadow: 0 0 0 1px rgba(24, 22, 19, 0.08), 0 14px 32px -8px rgba(24, 22, 19, 0.3);
}
.lang-option {
  display: block; width: 100%; min-height: 36px; padding: 6px 10px; text-align: left;
  border: 0; border-radius: max(0px, calc(var(--radius-button, 9px) - 2px)); background: transparent;
  color: var(--text, #1f1d1a); font: inherit; cursor: pointer;
}
.lang-option:hover, .lang-option.active { background: var(--chip-background, #f2f1ec); }
.lang-option.active { font-weight: 600; }

/* The body scrolls; the footer stays in view (styleParts.js). */
.body {
  min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  padding: 0 22px; scrollbar-width: thin; scrollbar-color: var(--line-strong, #d2cfc8) transparent;
}
.card > .body:first-child, .card > .langs + .body { padding-top: 18px; }
`;

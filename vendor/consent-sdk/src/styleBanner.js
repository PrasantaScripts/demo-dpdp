// The banner's bar (owner, 2026-11-29): docked at the bottom of the window,
// the words on the left and the answers on the right; one column on a narrow
// screen. Manage preferences opens the full card, drawn as the modal is.

export const BANNER_CSS = `
.banner {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147483000;
  background: var(--surface, #fff);
  box-shadow: 0 -1px 0 rgba(24, 22, 19, 0.1), 0 -8px 24px -12px rgba(24, 22, 19, 0.22);
  animation: dpdp-dock 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.banner .stack { max-width: 1120px; margin: 0 auto; }
.banner-card {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 360px); gap: 14px 32px; align-items: center;
  padding: 18px 24px max(18px, env(safe-area-inset-bottom));
  border-radius: 0; box-shadow: none; background: transparent; animation: none;
}
.banner-top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.banner .title { font-size: 1.15em; }
.banner-top .app { font-size: 12px; font-weight: 500; color: var(--muted, #5c5852); }
.banner-top .langs { margin-inline-start: auto; }
.banner-line { margin: 6px 0 0; color: var(--text, #1f1d1a); text-wrap: pretty; }
.banner-purposes { margin: 4px 0 0; font-size: 12px; font-weight: 600; color: var(--muted, #5c5852); text-wrap: pretty; }
.banner .rights { margin-top: 6px; }
.banner-actions { display: grid; gap: 8px; }
.banner-actions .message { margin: 0; }
.btn.manage { width: 100%; }
@container (max-width: 720px) {
  .banner-card { grid-template-columns: minmax(0, 1fr); gap: 14px; padding-left: 18px; padding-right: 18px; }
}
`;

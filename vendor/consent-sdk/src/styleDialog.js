// The withdrawal confirmation: a panel over the card, on its own scrim. On a
// phone it rises from the bottom edge like the sheet it sits in.

export const DIALOG_CSS = `
.card .confirm {
  position: absolute; inset: 0; z-index: 10;
  display: flex; align-items: center; justify-content: center; padding: 16px;
  border-radius: inherit; background: rgba(24, 22, 19, 0.42);
  animation: dpdp-fade 140ms ease-out both;
}
.confirm-panel {
  width: 100%; max-width: 360px; max-height: 100%; overflow: auto; padding: 20px;
  background: var(--surface, #fff); color: var(--text, #1f1d1a);
  border-radius: var(--inner-radius);
  box-shadow: 0 1px 2px rgba(24, 22, 19, 0.1), 0 18px 40px -12px rgba(24, 22, 19, 0.4);
  outline: none;
  animation: dpdp-rise 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.confirm-title { margin: 0 0 8px; font-size: 1.23em; line-height: 1.35; font-weight: 650; text-wrap: balance; }
.confirm-text { margin: 0; color: var(--muted, #5c5852); text-wrap: pretty; }
.confirm-list { margin: 8px 0 12px; padding: 0; padding-inline-start: 1.2em; font-weight: 600; }
.confirm-list li + li { margin-top: 2px; }
.confirm-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 18px; }
@container (max-width: 300px) {
  .confirm-buttons { grid-template-columns: 1fr; }
}
`;

// Inside the phone sheet (styleLayouts.js SHEET_CSS adds this too).
export const DIALOG_SHEET_CSS = `
.card .confirm { align-items: flex-end; padding: 0; }
.confirm-panel { max-width: none; border-radius: var(--inner-radius) var(--inner-radius) 0 0; padding-bottom: max(20px, env(safe-area-inset-bottom)); }
`;

import React, { useEffect, useRef, useState } from 'react';
import { renderScreen } from '@dpdp/consent-sdk/src/render.js';
import { SHEET_CSS } from '@dpdp/consent-sdk/src/styles.js';
import { scenarioSetup } from './previewScenarios.js';

// The live preview, drawn by the SDK itself (2026-11-12): the very function
// that shows the widget inside the customer's application
// (sdk/js-sdk/src/render.js) draws it here too, so the preview is the same
// widget — the consent banner or the preference centre — and not a copy
// that can drift from it.
//
// The only differences are for the preview's sake, in PREVIEW_CSS: the
// widget sits inside the preview stage (PreviewStage.jsx) rather than over
// the whole page, it does not replay its entrance on every redraw, and the
// SDK's own language chips are hidden (the editor's "Preview in" switch
// chooses the language). Pressing its buttons saves nothing.

export const PREVIEW_CSS = `
/* CMP live preview only: drawn inside the stage, not over the page. */
.overlay, .banner { position: absolute; z-index: 1; }
.overlay, .banner, .card { animation: none; }
.langs { display: none; }
`;

// No documents: one shared empty list, so the memo sees the same props.
const NONE = [];

// A phone frame is narrower than the window, so the SDK's own phone rules
// (a media query on the window) are added for it by hand.
export function previewCss(device) {
  return device === 'mobile' ? `${PREVIEW_CSS}\n${SHEET_CSS}` : PREVIEW_CSS;
}

/**
 * @param {object} screen   a screen as GET /sdk/v1/screens sends it (sdkPreviewScreen.js)
 * @param {'ask'|'prefcenter'} mode
 * @param {string} language
 * @param {string} applicationName
 * @param {object} grievance  { name, email, phone }
 * @param {string} [scenario] a state from previewScenarios.js
 * @param {Array} [policies]       the application's documents, for "More information" (previewPolicyOptions)
 * @param {Array} [legitimateUses] its uses without consent, listed read-only
 * @param {Function} [loadPolicy]  (kind, language) → Promise<{ title, body, language }>
 */
// Memoised (2026-12-08): the designer re-renders on every key and click, and
// with the same props there is nothing to redraw, so this is skipped.
export const SdkPreview = React.memo(function SdkPreview({ screen, mode, language, applicationName, grievance, scenario = '', policies = NONE, legitimateUses = NONE, loadPolicy }) {
  const boxRef = useRef(null);
  // Bumped when the widget closes itself (I agree, Not now, Close): draw it again.
  const [round, setRound] = useState(0);
  // The latest reader text, without a redraw when only a text changed.
  const loadPolicyRef = useRef(loadPolicy);
  loadPolicyRef.current = loadPolicy;
  // Redraw only when what is drawn changes, not on every keystroke elsewhere.
  const drawKey = JSON.stringify({ screen, mode, language, applicationName, grievance, scenario, round, policies, legitimateUses });

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !screen) return undefined;
    // The SDK puts focus on its card; the editor keeps its own focus and scroll.
    const focusedBefore = document.activeElement;
    const scrollBefore = [window.scrollX, window.scrollY];
    const setup = scenarioSetup(scenario, screen, language);
    let disposed = false;
    let widget = null;
    try {
      widget = renderScreen({
        screen,
        applicationName,
        grievance,
        mode,
        language,
        accepted: setup.accepted,
        currentConsent: setup.currentConsent,
        policies,
        legitimateUses,
        loadPolicy: (kind, wanted) => (loadPolicyRef.current ? loadPolicyRef.current(kind, wanted) : Promise.resolve(null)),
        // Preview only: nothing is saved, nothing is fetched.
        send: async () => (setup.failSave ? { ok: false, message: setup.failSave } : { ok: true }),
        loadLanguage: async () => null,
        onClose: () => { if (!disposed) setRound((value) => value + 1); }
      });
      // The SDK attaches the widget to the page body; bring it into the box.
      if (widget.host.parentNode !== box) box.replaceChildren(widget.host);
      setup.after(widget.host.shadowRoot);
    } catch {
      box.textContent = 'The preview could not be drawn.';
    }
    if (focusedBefore && focusedBefore !== document.body && typeof focusedBefore.focus === 'function') {
      focusedBefore.focus({ preventScroll: true });
    }
    if (window.scrollX !== scrollBefore[0] || window.scrollY !== scrollBefore[1]) {
      window.scrollTo(scrollBefore[0], scrollBefore[1]);
    }
    return () => {
      disposed = true;
      widget?.close();
    };
  }, [drawKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // The widget's shadow root inherits this language, so a screen reader reads
  // a हिन्दी or বাংলা preview in that language and :lang() rules apply
  // (WCAG 3.1.2). The SDK marks its own card with the language too.
  return <div ref={boxRef} lang={language || 'en'} data-sdk-preview={screen?.widget_type || ''} />;
});

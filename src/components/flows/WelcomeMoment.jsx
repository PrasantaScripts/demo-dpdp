import React, { useCallback, useEffect, useRef, useState } from 'react';

import { prefersReducedMotion } from '@/components/theme/ThemeProvider.jsx';
import { greetingLine } from '@/lib/greeting.js';

// The post-login greeting (docs/DESIGN.md §9.2). Shown once per sign-in, on
// top of Monitor, which keeps loading underneath. It never adds waiting time:
// it ends at the later of MIN_MS and the page data being ready, and never
// later than MAX_MS. Click, any key or Esc ends it at once.
//
// Usage (AppShell, Phase 5):
//   {showWelcome ? (
//     <WelcomeMoment name={user.name} organisationName={org.name}
//       ready={monitorReady} onDone={() => setShowWelcome(false)} />
//   ) : null}

export const MIN_MS = 600;
export const MAX_MS = 1200;

// Keyframes live with the component: this is the only motion over 250ms in
// the product (DESIGN.md §7), so it is not a shared token.
const WELCOME_CSS = `
@keyframes welcome-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes welcome-line { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes welcome-fade { from { opacity: 0; } to { opacity: 1; } }
`;

// Full motion: the text rises 8px and fades in; the line draws left to right.
const FULL_TEXT_ANIMATION = 'welcome-rise 400ms var(--ease-emphasized-decelerate) both';
const FULL_LINE_ANIMATION = 'welcome-line 600ms var(--ease-standard) both';
// Reduced motion: no movement, one short opacity fade.
const REDUCED_ANIMATION = 'welcome-fade 300ms var(--ease-standard) both';

/** Move focus to the screen once the overlay is gone, so keyboard users land in the page. */
function focusMainRegion() {
  const main = document.getElementById('main');
  if (!main) return;
  // <main> is not focusable by default; -1 makes it a focus target without adding a tab stop.
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  main.focus({ preventScroll: true });
}

export function WelcomeMoment({ name, organisationName, ready = false, onDone }) {
  // Fixed at mount: the greeting must not change while it is on screen.
  const [greeting] = useState(() => greetingLine(name, new Date()));
  const [reducedMotion] = useState(() => prefersReducedMotion());
  const [minimumElapsed, setMinimumElapsed] = useState(false);

  const overlayRef = useRef(null);
  const finishedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // Ends the moment exactly once, whichever way it ends.
  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onDoneRef.current) onDoneRef.current();
    focusMainRegion();
  }, []);

  // The two clocks: the minimum on screen, and the hard cap.
  useEffect(() => {
    const minimumTimer = setTimeout(() => setMinimumElapsed(true), MIN_MS);
    const maximumTimer = setTimeout(finish, MAX_MS);
    return () => {
      clearTimeout(minimumTimer);
      clearTimeout(maximumTimer);
    };
  }, [finish]);

  // Between the two: end as soon as the data is ready.
  useEffect(() => {
    if (minimumElapsed && ready) finish();
  }, [minimumElapsed, ready, finish]);

  // Any key skips it, wherever focus happens to be.
  useEffect(() => {
    const onKeyDown = () => finish();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  // Hold focus on the overlay while it shows so keys do not reach the page
  // underneath; finish() hands focus to <main>.
  useEffect(() => {
    if (overlayRef.current) overlayRef.current.focus({ preventScroll: true });
  }, []);

  const subline = organisationName ? `${organisationName} · DPDP Service Desk` : 'DPDP Service Desk';
  const textAnimation = reducedMotion ? REDUCED_ANIMATION : FULL_TEXT_ANIMATION;
  const lineAnimation = reducedMotion ? REDUCED_ANIMATION : FULL_LINE_ANIMATION;

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      onClick={finish}
      data-testid="welcome-moment"
      data-motion={reducedMotion ? 'reduced' : 'full'}
      className="fixed inset-0 z-[100] flex cursor-default items-center justify-center bg-background outline-none"
    >
      <style>{WELCOME_CSS}</style>
      <div className="flex flex-col items-center px-4 text-center">
        <div role="status" aria-live="polite" style={{ animation: textAnimation }} data-part="text">
          <p className="text-metric font-medium text-foreground">{greeting}</p>
          <p className="mt-2 text-base text-muted-foreground">{subline}</p>
        </div>
        <span
          aria-hidden
          data-part="line"
          className="mt-5 block h-px w-[120px] origin-left bg-primary"
          style={{ animation: lineAnimation }}
        />
      </div>
    </div>
  );
}

export default WelcomeMoment;

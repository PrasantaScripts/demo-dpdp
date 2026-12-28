import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/primitives/popover.jsx';
import { modifierLabel } from '@/hooks/useKeyboardShortcut.js';
import { useMediaQuery } from '@/hooks/useMediaQuery.js';

// The optional first-run tour (docs/SCREEN_SPECS.md §13): offered once per
// user, right after the welcome moment of a sign-in. At most four stops, each
// a popover pointing at a real control of the shell. Ending it in any way
// (Not now, Done, the close button, Esc, a click elsewhere) remembers it for
// that user in this browser. No tour library: the shared Popover, anchored to
// the shell's own elements.

const TOUR_DONE_PREFIX = 'dpdp.tour.done.';
// The stops point at the full sidebar and header, so the tour waits for a
// screen where they are laid out (DESIGN.md §6); it stays on offer until then.
const TOUR_QUERY = '(min-width: 1024px)';

export function tourDoneKey(userId) {
  return `${TOUR_DONE_PREFIX}${userId}`;
}

export function isTourDone(userId) {
  try {
    return window.localStorage.getItem(tourDoneKey(userId)) === '1';
  } catch {
    // No storage: never offer it, rather than offering it on every sign-in.
    return true;
  }
}

function rememberTourDone(userId) {
  try { window.localStorage.setItem(tourDoneKey(userId), '1'); } catch { /* not remembered */ }
}

/** The stops, in order. Each points at an element the shell already renders. */
function tourStops() {
  return [
    {
      id: 'sidebar', selector: 'nav[aria-label="Main"]', side: 'right', align: 'start',
      title: 'Modules, grouped by job',
      text: 'Overview, Requests, Governance and Investigate. Click a group name to fold it away.'
    },
    {
      id: 'search', selector: 'header [data-slot="search-trigger"]', side: 'bottom', align: 'end',
      title: 'Search everything',
      text: `Find any record, page or action. Press ${modifierLabel('k')} from anywhere.`
    },
    {
      id: 'info', selector: 'header button[aria-label="About this page"]', side: 'bottom', align: 'start',
      title: 'What this page is for',
      text: 'The info button by each page title explains the page, its steps and the DPDP clauses behind it.'
    },
    {
      id: 'help', selector: 'button[aria-label="Help"]', side: 'right', align: 'end',
      title: 'Help when you need it',
      text: 'Guides, keyboard shortcuts, the glossary, and how to reach Humaineeti.'
    }
  ];
}

/** Puts focus back in the screen once the tour is gone. */
function focusMainRegion() {
  const main = document.getElementById('main');
  if (main) main.focus({ preventScroll: true });
}

/**
 * @param {object} props
 * @param {string} props.userId  the signed-in user; the "done" flag is per user
 */
export function FirstRunTour({ userId }) {
  // 'offer' first, then the index of the stop on screen, or null once it ends.
  const [stage, setStage] = useState(() => (isTourDone(userId) ? null : 'offer'));

  // Only the stops whose element is on screen (a page without the info
  // button, say, skips that stop).
  const stops = useMemo(() => {
    const present = [];
    for (const stop of tourStops()) {
      const element = document.querySelector(stop.selector);
      if (element) present.push({ ...stop, element });
    }
    return present;
  }, []);

  // Once the tour is under way, each new stop puts focus on its main button,
  // so Enter keeps going and Esc ends it. (The offer leaves focus alone.)
  const contentRef = useRef(null);
  useEffect(() => {
    if (typeof stage !== 'number' || !contentRef.current) return;
    const primary = contentRef.current.querySelector('[data-tour-primary]');
    if (primary) primary.focus();
  }, [stage]);

  const wideEnough = useMediaQuery(TOUR_QUERY);
  if (stage === null || stops.length === 0 || !wideEnough) return null;

  function end() {
    rememberTourDone(userId);
    setStage(null);
    focusMainRegion();
  }

  const offering = stage === 'offer';
  // The offer sits by the Help menu, out of the way of the screen's header
  // (or by the first stop when there is no Help button).
  const stop = offering ? (stops.find((candidate) => candidate.id === 'help') || stops[0]) : stops[stage];
  const isLast = !offering && stage === stops.length - 1;

  return (
    <Popover open onOpenChange={(open) => { if (!open) end(); }}>
      <PopoverAnchor key={offering ? 'offer' : stop.id} virtualRef={{ current: stop.element }} />
      <PopoverContent
        ref={contentRef}
        side={stop.side}
        align={stop.align}
        sideOffset={8}
        collisionPadding={16}
        className="w-80 p-0"
        data-testid="first-run-tour"
        data-stop={offering ? 'offer' : stop.id}
        aria-label={offering ? 'Tour of the desk' : stop.title}
        // The offer must not take focus from the screen (the effect above
        // moves it once the person chooses to take the tour).
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="flex items-start justify-between gap-3 px-4 pt-3">
          <p className="text-xs text-muted-foreground">
            {offering ? 'New here?' : <span className="font-mono tabular-nums">{stage + 1} of {stops.length}</span>}
          </p>
          <button
            type="button"
            onClick={end}
            aria-label="End tour"
            className="state-layer -mr-2 -mt-1 grid size-7 place-items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="px-4 pb-4">
          <p className="text-lg font-semibold text-foreground">{offering ? 'Take a short tour' : stop.title}</p>
          <p className="mt-1 text-base text-muted-foreground">
            {offering ? `${stops.length} stops: where things are and where to get help. Under a minute.` : stop.text}
          </p>
          <div className="mt-4 flex items-center justify-end gap-2">
            {offering && <Button variant="ghost" size="sm" onClick={end}>Not now</Button>}
            {offering && <Button size="sm" onClick={() => setStage(0)}>Show me around</Button>}
            {!offering && stage > 0 && <Button variant="ghost" size="sm" onClick={() => setStage(stage - 1)}>Back</Button>}
            {!offering && !isLast && <Button size="sm" data-tour-primary onClick={() => setStage(stage + 1)}>Next</Button>}
            {isLast && <Button size="sm" data-tour-primary onClick={end}>Done</Button>}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

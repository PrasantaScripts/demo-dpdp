// The designer's four steps (docs/SCREEN_SPECS.md §5) and how complete each
// one is, worked out from the screen and the checks (lib/screenLint.js).
// The Basics step went on 2026-12-22 (owner) with the widget type picker:
// every new screen is the banner and its preference centre, and the name is
// edited in the designer's header.

export const STEPS = [
  { id: 'purposes', label: 'Purposes & data' },
  { id: 'notice', label: 'Notice & languages' },
  { id: 'branding', label: 'Branding' },
  { id: 'review', label: 'Review & publish' }
];

export const STEP_IDS = STEPS.map((step) => step.id);

// Which step fixes a failing check. Checks with no step here are set by the
// screen template or elsewhere (see FIX_OUTSIDE and FIX_IN_HEADER).
const STEP_OF_CHECK = {
  C3: 'purposes',
  C4: 'purposes',
  C6: 'purposes',
  C8: 'purposes',
  C9: 'purposes',
  C10: 'purposes',
  C11: 'purposes',
  C17: 'purposes',
  // A legitimate use asked for consent (2026-12-22): remove it here.
  C18: 'purposes',
  C2: 'notice',
  C7: 'notice'
};

// Checks fixed on another page.
export const FIX_OUTSIDE = {
  C15: { href: '/settings/organization', label: 'Open Settings → Organization' }
};

// Checks fixed in the designer's header: the field to put the cursor in.
export const FIX_IN_HEADER = {
  C1: 'consent-screen-name'
};

export function stepOfCheck(checkId) {
  return STEP_OF_CHECK[checkId] || null;
}

function failing(checks, ids) {
  return checks.some((check) => ids.includes(check.id) && !check.pass && check.level !== 'warn');
}

/**
 * The StepRail's steps with their state: 'done', 'error' or 'todo'.
 * @param {object} input
 * @param {object} input.screen
 * @param {object[]} input.checks          lint results shown on the page
 * @param {number} input.languagesLeft     offered languages not translated yet
 * @param {boolean} input.nothingToPublish live and unchanged
 */
export function stepStates({ screen, checks, languagesLeft, nothingToPublish }) {
  const purposeCount = screen?.purposes?.length || 0;
  const states = {};

  if (purposeCount === 0) states.purposes = 'todo';
  else if (failing(checks, ['C3', 'C4', 'C6', 'C8', 'C9', 'C10', 'C11', 'C18'])) states.purposes = 'error';
  else states.purposes = 'done';

  if (purposeCount === 0) states.notice = 'todo';
  else if (failing(checks, ['C2', 'C7'])) states.notice = 'error';
  else states.notice = languagesLeft > 0 ? 'todo' : 'done';

  states.branding = 'done';

  if (nothingToPublish) states.review = 'done';
  else if (failing(checks, ['C12', 'C13', 'C14', 'C15'])) states.review = 'error';
  else states.review = 'todo';

  return STEPS.map((step) => ({ ...step, state: states[step.id] }));
}

/** A short line under each step label in the rail. */
export function stepDescriptions({ screen, checks, languagesTotal, languagesDone }) {
  const purposeCount = screen?.purposes?.length || 0;
  let passing = 0;
  for (const check of checks) if (check.pass) passing += 1;
  return {
    purposes: purposeCount === 0 ? 'None yet' : `${purposeCount} purpose${purposeCount === 1 ? '' : 's'}`,
    notice: languagesTotal === 0 ? 'English only' : `${languagesDone} of ${languagesTotal} translated`,
    branding: screen?.accent_hex || '',
    review: `${passing}/${checks.length} checks pass`
  };
}

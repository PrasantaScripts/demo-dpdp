// Plain wording for the screen checks whose label or reference uses developer
// terms (review finding R-11). lib/screenLint.js is parity-locked with the
// server, so its results are reworded here, when the designer reads them.

const PLAIN_LABELS = {
  C1: 'The screen has an English name',
  C4: 'Every purpose appears once'
};

// A reference that is an internal rule name, not a clause or control: the
// check's own code is shown instead (muted, like any non-clause reference).
const INTERNAL_REFERENCES = new Set(['lint.name']);

/**
 * The check as the designer shows it: same id, level, pass and reason, with
 * plain words in place of developer terms.
 *
 * @param {{ id: string, ref: string, label: string }} check  one lintScreen() row
 */
export function plainCheck(check) {
  const label = PLAIN_LABELS[check.id] || check.label;
  const ref = INTERNAL_REFERENCES.has(check.ref) ? check.id : check.ref;
  if (label === check.label && ref === check.ref) return check;
  return { ...check, label, ref };
}

// One place that decides the colour of every severity and status
// (docs/DESIGN.md §2.3). Colour is never used alone: the badges that read
// this also show the label and a square marker or icon.

/** @typedef {'critical-solid'|'critical'|'warning'|'success'|'info'|'neutral'} Tone */

const SEVERITY_TONES = {
  critical: 'critical-solid',
  high: 'critical',
  medium: 'warning',
  low: 'neutral'
};

const STATUS_TONES = {
  // Needs action now.
  overdue: 'critical', failed: 'critical', fail: 'critical', missing: 'critical', blocked: 'critical',
  'retention violation': 'critical', violation: 'critical', breach: 'critical', rejected_by_lint: 'critical',
  // Needs attention.
  'needs rework': 'warning', needs_rework: 'warning', expiring: 'warning', review: 'warning',
  pending_approval: 'warning',
  stale: 'warning', 'out of date': 'warning', warn: 'warning', partial: 'warning',
  // Done and healthy.
  published: 'success', active: 'success', responded: 'success', pass: 'success', passed: 'success',
  accepted: 'success', approved: 'success', done: 'success', resolved: 'success', delivered: 'success',
  compliant: 'success', contained: 'success',
  // Moving.
  new: 'info', 'in progress': 'info', in_progress: 'info', translating: 'info', open: 'info', queued: 'info',
  acknowledged: 'info',
  // Quiet.
  draft: 'neutral', archived: 'neutral', retired: 'neutral', expired: 'neutral', rejected: 'neutral',
  revoked: 'neutral', disabled: 'neutral', invited: 'neutral', withdrawn: 'neutral', declined: 'neutral',
  inactive: 'neutral', dismissed: 'neutral'
};

function normalise(value) {
  return String(value ?? '').trim().toLowerCase();
}

/** Tone for a severity ("critical", "high", "medium", "low"); unknown → neutral. */
export function severityTone(severity) {
  return SEVERITY_TONES[normalise(severity)] || 'neutral';
}

/** Tone for a status or state label; unknown → neutral. */
export function statusTone(status) {
  const key = normalise(status);
  return STATUS_TONES[key] || STATUS_TONES[key.replace(/\s+/g, '_')] || 'neutral';
}

/**
 * The one name for a consent screen or notice waiting for approval, in every
 * list, badge and view (phase6-review R-14). It is statusLabel('pending_approval').
 */
export const PENDING_APPROVAL_LABEL = 'Pending approval';

/** Sentence-case label for a raw status value: "pending_approval" → "Pending approval". */
export function statusLabel(status) {
  const text = String(status ?? '').replace(/_/g, ' ').trim();
  return text === '' ? '' : text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

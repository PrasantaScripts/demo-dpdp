// Where each clickable figure on Monitor goes (docs/SCREEN_SPECS.md §1, §2):
// the target screen, already filtered. The query keys follow the DataTable
// kit's URL format (web/src/lib/tableUrlState.js): `view=<id>` picks a
// segmented view, `f.<column>=in:<a>|<b>` a filter and `q=` the search.
// A screen that does not know a key simply ignores it, so a link never breaks.
//
// The view ids are the keys of each screen's filter chips today
// (DSAR: open / overdue / responded; Vendors: missing / in_progress /
// expiring / active; Notices: needs / published).

function withQuery(path, params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/** Root cause, optionally filtered to some severities ("high", "critical"). */
export function rootCauseLink({ severities, search } = {}) {
  return withQuery('/rca', {
    'f.severity': severities && severities.length > 0 ? `in:${severities.join('|')}` : undefined,
    q: search
  });
}

export function dsarDeskLink(view) {
  return withQuery('/dsar', { view });
}

export function vendorDeskLink(view) {
  return withQuery('/vendors', { view });
}

export function noticesLink(view) {
  return withQuery('/notices', { view });
}

/** Clause ↔ Control, searched for one clause ("S.8(2)"). */
export function clauseLink(clause) {
  return withQuery('/clauses', { q: clause });
}

export const CONSENT_MANAGER_PATH = '/consent';
export const ANALYSIS_RUNS_PATH = '/settings/analysis-runs';

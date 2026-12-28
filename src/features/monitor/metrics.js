// The figures at the top of Monitor, built from what the page already loads
// (docs/SCREEN_SPECS.md §2, owner decision D-10). Pure functions, no React.
//
// Sources:
// - Compliance score, open violations and DPIA coverage: GET /ui/monitor.
// - Active consents and withdrawals: GET /consent/summary, the request the
//   Consent record vault already makes (`total_consents`, and the sum of
//   `purposes[].withdrawn`).
// - DSARs, consent opt-in rate and screen drop-off have no real source yet.
//   /ui/monitor still returns seed numbers for them, so they read
//   "Not measured yet" instead of a figure that is not true.
//
// No tile shows a change or a sparkline: there is no history to draw them
// from (NB-07).
import { rootCauseLink, dsarDeskLink, vendorDeskLink, noticesLink, CONSENT_MANAGER_PATH } from './monitorLinks.js';
import { pluralise } from './displayText.js';

export const NOT_MEASURED = 'Not measured yet';
export const NO_RUN = 'No analysis run yet';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

/** Severity rank for sorting: critical first, unknown last. */
export function severityRank(severity) {
  const index = SEVERITY_ORDER.indexOf(String(severity || '').toLowerCase());
  return index === -1 ? SEVERITY_ORDER.length : index;
}

/** { critical: 0, high: 2, medium: 2, low: 1 } */
export function countBySeverity(violations) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const violation of violations) {
    const severity = String(violation.severity || '').toLowerCase();
    if (severity in counts) counts[severity] += 1;
  }
  return counts;
}

/** "2 high · 2 medium · 1 low" (severities with no violations are left out). */
export function severitySplitText(violations) {
  const counts = countBySeverity(violations);
  const parts = [];
  for (const severity of SEVERITY_ORDER) {
    if (counts[severity] > 0) parts.push(`${counts[severity]} ${severity}`);
  }
  return parts.join(' · ');
}

/** Top `limit` violations: most severe first, then the oldest detection first. */
export function needsAttention(violations, limit = 10) {
  const sorted = [...violations];
  sorted.sort((first, second) => {
    const bySeverity = severityRank(first.severity) - severityRank(second.severity);
    if (bySeverity !== 0) return bySeverity;
    return String(first.detected_on || '').localeCompare(String(second.detected_on || ''));
  });
  return sorted.slice(0, limit);
}

function findKpi(monitor, key) {
  return (monitor.kpis || []).find((kpi) => kpi.key === key) || {};
}

/** Total withdrawals across the vault's purposes. */
function totalWithdrawn(summary) {
  let total = 0;
  for (const purpose of summary?.purposes || []) total += Number(purpose.withdrawn || 0);
  return total;
}

/**
 * Value and note for a figure read from the vault, by the state of that read.
 * @param {{ status: 'loading'|'ready'|'error', summary: object|null }} vault
 */
function vaultFigure(vault, readValue) {
  if (vault.status === 'ready') return { value: readValue(vault.summary), note: 'From the consent record vault' };
  if (vault.status === 'error') return { value: null, note: 'The consent vault could not be read' };
  return { value: null, note: 'Reading the consent vault' };
}

/**
 * The four headline tiles: compliance score, open violations, DSARs and
 * consent opt-in rate.
 * @returns {Array<{ key: string, label: string, value: any, unit?: string, description?: string, tone?: string, href?: string, notMeasured?: boolean }>}
 */
export function primaryMetrics(monitor, { hasRun }) {
  const score = findKpi(monitor, 'score');
  const violations = monitor.violations || [];
  const counts = countBySeverity(violations);
  const highCount = counts.critical + counts.high;

  let violationsNote = hasRun ? 'None open' : NO_RUN;
  if (violations.length > 0) violationsNote = severitySplitText(violations);

  return [
    {
      key: 'score', label: 'Compliance score', value: score.value ?? null, unit: score.unit,
      description: score.sub, href: '/clauses'
    },
    {
      key: 'violations', label: 'Open violations', value: violations.length, description: violationsNote,
      tone: highCount > 0 ? 'critical' : undefined, href: rootCauseLink()
    },
    { key: 'dsar', label: 'DSARs (open / overdue)', notMeasured: true, href: dsarDeskLink('open') },
    { key: 'optin', label: 'Consent opt-in rate', notMeasured: true, href: CONSENT_MANAGER_PATH }
  ];
}

/**
 * The compact strip under the headline tiles: DPIA coverage, active
 * consents, withdrawals and screen drop-off. `onOpenVault` makes the two
 * vault figures jump to the vault card.
 */
export function secondaryMetrics(monitor, vault, { onOpenVault }) {
  const dpia = findKpi(monitor, 'dpia');
  const consents = vaultFigure(vault, (summary) => summary?.total_consents ?? 0);
  const withdrawals = vaultFigure(vault, totalWithdrawn);

  return [
    {
      key: 'dpia', label: 'DPIA coverage', value: dpia.value ?? null, unit: dpia.unit,
      note: dpia.sub, href: '/ropa'
    },
    { key: 'consents', label: 'Active consents', value: consents.value, note: consents.note, onClick: onOpenVault },
    { key: 'withdrawals', label: 'Withdrawals', value: withdrawals.value, note: withdrawals.note, onClick: onOpenVault },
    { key: 'dropoff', label: 'Screen drop-off', notMeasured: true, href: CONSENT_MANAGER_PATH }
  ];
}

/**
 * The parts of the line under the greeting, from real data only. Each part
 * links to the screen that holds those records.
 * @returns {Array<{ text: string, href: string }>}
 */
export function attentionSummary(monitor) {
  const parts = [];
  const counts = countBySeverity(monitor.violations || []);
  const severeCount = counts.critical + counts.high;
  if (severeCount > 0) {
    const severities = counts.critical > 0 ? ['critical', 'high'] : ['high'];
    parts.push({
      text: `${severeCount} high-severity ${pluralise(severeCount, 'violation')}`,
      href: rootCauseLink({ severities })
    });
  }

  const missingContracts = Number(monitor.vendors?.missing || 0);
  if (missingContracts > 0) {
    parts.push({
      text: `${missingContracts} ${pluralise(missingContracts, 'vendor')} without a contract`,
      href: vendorDeskLink('missing')
    });
  }

  const withoutNotice = Number(monitor.notices?.without_notice || 0);
  if (withoutNotice > 0) {
    parts.push({
      text: `${withoutNotice} ${pluralise(withoutNotice, 'activity', 'activities')} without a notice`,
      href: noticesLink('needs')
    });
  }
  return parts;
}

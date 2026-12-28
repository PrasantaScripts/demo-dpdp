// GET /ui/monitor — the landing page. Everything is counted from the records:
// open findings, the check register, the DPIA, notices and vendors.
import { formatClause } from '@/lib/formatClause.js';
import { DPIA_GROUPS } from '../data/analysis.js';
import { BREACH_TEMPLATES } from '../data/templates.js';
import { dayString } from '../dates.js';
import {
  activitiesOf, activityName, applicationNameOf, checksOf, isoDay, noticeBlockers,
  noticesOf, openFindingsOf, purposesWithoutNotice, countBy
} from './shared.js';
import { vendorCounts, vendorRowsOf } from './vendorsPage.js';

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const RISK_RANK = { low: 0, medium: 1, high: 2 };

export function violationRow(finding) {
  return {
    id: finding.violation_id,
    ref: finding.violation_ref,
    severity: finding.severity,
    app: applicationNameOf(finding.application_id),
    title: finding.title,
    clause: finding.clauses[0],
    activity: activityName(finding.activity_id) || '—',
    detected_on: isoDay(finding.detected_on),
    finding: finding.finding,
    pii: [...finding.pii],
    trace: finding.trace,
    lineages: finding.lineages,
    code_paths: finding.code_paths
  };
}

/** Open violations, most severe first, then by id. */
export function openViolationRows(applicationId) {
  const rows = openFindingsOf(applicationId).map(violationRow);
  rows.sort((first, second) => {
    const bySeverity = SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity];
    if (bySeverity !== 0) return bySeverity;
    return first.id.localeCompare(second.id);
  });
  return rows;
}

function highestRisk(levels) {
  let highest = 'low';
  for (const level of levels) {
    if (RISK_RANK[level] > RISK_RANK[highest]) highest = level;
  }
  return highest;
}

export function dpiaGroupsOf(applicationId) {
  const appName = applicationNameOf(applicationId);
  const groups = [];
  for (const group of DPIA_GROUPS[applicationId] || []) {
    const activities = group.activities.map((entry) => ({
      activity: activityName(entry.activity_id),
      inherent: entry.inherent,
      residual: entry.residual,
      last_assessed: dayString(-entry.last_assessed),
      findings: [...entry.findings],
      mitigations: [...entry.mitigations]
    }));
    groups.push({
      key: group.key,
      name: group.name,
      app: appName,
      residual: highestRisk(activities.map((activity) => activity.residual)),
      line: group.line,
      activities
    });
  }
  return groups;
}

export function dpiaCoverage(applicationId) {
  const groups = dpiaGroupsOf(applicationId);
  let assessed = 0;
  let highResidual = 0;
  for (const group of groups) {
    for (const activity of group.activities) {
      assessed += 1;
      if (activity.residual === 'high') highResidual += 1;
    }
  }
  return { assessed, total: activitiesOf(applicationId).length, high_residual: highResidual };
}

/** The Consent notices panel: published, missing, passing, and the top gaps. */
export function noticesSummary(applicationId) {
  const published = noticesOf(applicationId).filter((notice) => notice.version > 0);
  const failing = [];
  for (const notice of published) {
    const blockers = noticeBlockers(notice);
    if (blockers.length > 0) failing.push({ notice, blockers });
  }
  const missing = purposesWithoutNotice(applicationId);

  const gapParts = [];
  for (const entry of failing) {
    const first = entry.blockers[0];
    gapParts.push(`${entry.notice.code}: ${first.label.toLowerCase()} (${formatClause(first.ref)})`);
  }
  for (const purpose of missing) {
    gapParts.push(`no notice for “${purpose.title}” (S.5(1))`);
  }

  return {
    published: published.length,
    without_notice: missing.length,
    checks: `${published.length - failing.length}/${published.length}`,
    gaps: gapParts.length ? `Top gaps: ${gapParts.join(' · ')}` : 'Every published notice passes the required checks.'
  };
}

export function buildMonitorPage(applicationId) {
  const checks = checksOf(applicationId);
  const coverage = dpiaCoverage(applicationId);
  const violations = openViolationRows(applicationId);
  const counts = vendorCounts(vendorRowsOf(applicationId));

  const kpis = [
    {
      key: 'score', label: 'Compliance score', value: String(checks.score), unit: '%', accent: 'ink',
      sub: `${checks.pass} of ${checks.total} checks · 1 application`
    },
    {
      key: 'violations', label: 'Open violations', value: String(violations.length), tone: 'bad', accent: 'bad',
      sub: `${countBy(violations, (row) => row.severity === 'high')} high severity`
    },
    {
      key: 'dpia', label: 'DPIA coverage', value: String(coverage.assessed), unit: `/${coverage.total}`, accent: 'ink',
      sub: `${coverage.high_residual} ${coverage.high_residual === 1 ? 'activity' : 'activities'} at high residual risk`
    }
  ];

  return {
    kpis,
    violations,
    dpia: dpiaGroupsOf(applicationId),
    dsar_perf: null,
    vendors: {
      active: counts.active,
      in_progress: counts.in_progress,
      expiring: counts.expiring,
      missing: counts.missing,
      line: `${counts.all} third parties receive personal data · ${counts.attention} need contract work`
    },
    vault: null,
    graph_validation: {
      total: checks.total,
      pass: checks.pass,
      review: checks.review,
      fail: checks.fail,
      legend: [
        { label: `${checks.pass} pass`, color: '#2f7a5b' },
        { label: `${checks.review} review — not observable in the lineage graph`, color: '#c07a10' },
        { label: `${checks.fail} fail — mapped to violations above`, color: '#c23c17' }
      ]
    },
    notices: noticesSummary(applicationId),
    breach_templates: BREACH_TEMPLATES
  };
}

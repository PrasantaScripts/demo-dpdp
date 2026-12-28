// Read models counted from records: the consent vault, the analysis runs
// list (story 5) and the AI usage report.
import { PII_CATALOGUE } from '@/fixtures/pii.js';
import { POLICY_TITLES } from '@/lib/policies.js';
import { db } from '../db.js';
import { CURRENT_RUN, PAST_RUNS } from '../data/analysis.js';
import { AI_RATES, TRANSLATION_RATES } from '../data/settings.js';
import { daysAgo } from '../dates.js';
import { applicationNameOf, checksOf, countBy, purposesOf } from './shared.js';
import { dpiaCoverage as dpiaCoverageOf } from './monitorPage.js';

// --- Consent vault ----------------------------------------------------------

function principalsOf(applicationId) {
  return db.principals.filter((principal) => principal.application_id === applicationId);
}

/** A person's latest event for each purpose: { purpose_key → event }. */
function currentStates(principal) {
  const latest = {};
  for (const event of principal.events) latest[event.purpose_key] = event;
  return latest;
}

function purposeTitle(applicationId, purposeKey) {
  const purpose = purposesOf(applicationId).find((candidate) => candidate.key === purposeKey);
  return purpose ? purpose.title : purposeKey;
}

function categoryOf(piiType) {
  for (const group of PII_CATALOGUE) {
    if (group.items.includes(piiType)) return group.group;
  }
  return 'Other';
}

export function consentSummary(applicationId) {
  const byPurpose = new Map();
  for (const principal of principalsOf(applicationId)) {
    const states = currentStates(principal);
    for (const [purposeKey, event] of Object.entries(states)) {
      if (!byPurpose.has(purposeKey)) byPurpose.set(purposeKey, { count: 0, withdrawn: 0 });
      const totals = byPurpose.get(purposeKey);
      if (event.decision === 'accepted') totals.count += 1;
      else totals.withdrawn += 1;
    }
  }

  const purposes = [];
  const piiCounts = new Map();
  let totalConsents = 0;
  for (const [purposeKey, totals] of byPurpose) {
    const purpose = purposesOf(applicationId).find((candidate) => candidate.key === purposeKey);
    const piiTypes = purpose ? purpose.pii_types : [];
    purposes.push({
      purpose_key: purposeKey,
      title: purposeTitle(applicationId, purposeKey),
      count: totals.count,
      withdrawn: totals.withdrawn,
      pii_types: [...piiTypes],
      retention_text: purpose ? purpose.retention_text : ''
    });
    totalConsents += totals.count;
    for (const piiType of piiTypes) {
      if (!piiCounts.has(piiType)) piiCounts.set(piiType, { count: 0, withdrawn: 0 });
      piiCounts.get(piiType).count += totals.count;
      piiCounts.get(piiType).withdrawn += totals.withdrawn;
    }
  }
  purposes.sort((first, second) => second.count - first.count);

  const piiCloud = [];
  for (const [piiType, totals] of piiCounts) {
    piiCloud.push({ pii_type: piiType, category: categoryOf(piiType), count: totals.count, withdrawn: totals.withdrawn });
  }
  piiCloud.sort((first, second) => second.count - first.count);

  return {
    purposes,
    pii_cloud: piiCloud,
    applications: db.applications.map((application) => ({ id: application.id, name: application.name })),
    total_consents: totalConsents
  };
}

/** One page of people, newest answer first (?limit= and ?offset=; all of them without). */
function pageOf(rows, { limit, offset } = {}) {
  const sorted = [...rows].sort((first, second) => second.occurred_at.localeCompare(first.occurred_at));
  const start = Number(offset) || 0;
  return limit ? sorted.slice(start, start + Number(limit)) : sorted.slice(start);
}

function drillRow(principal, event) {
  return {
    principal_id: principal.id,
    external_user_id: principal.external_user_id,
    name: principal.name,
    masked_email: principal.masked_email,
    purpose_key: event.purpose_key,
    status: event.decision,
    state: event.decision === 'accepted' ? 'active' : 'withdrawn',
    channel: event.channel,
    occurred_at: event.occurred_at,
    screen_display_id: event.screen_id,
    screen_version: event.screen_version
  };
}

export function purposePrincipals(applicationId, purposeKey, page) {
  const rows = [];
  for (const principal of principalsOf(applicationId)) {
    const event = currentStates(principal)[purposeKey];
    if (event) rows.push(drillRow(principal, event));
  }
  const purpose = purposesOf(applicationId).find((candidate) => candidate.key === purposeKey);
  return {
    purpose_key: purposeKey,
    title: purposeTitle(applicationId, purposeKey),
    active: countBy(rows, (row) => row.state === 'active'),
    withdrawn: countBy(rows, (row) => row.state === 'withdrawn'),
    retention_text: purpose ? purpose.retention_text : '',
    principals: pageOf(rows, page)
  };
}

export function piiPrincipals(applicationId, piiType, page) {
  const purposeKeys = purposesOf(applicationId)
    .filter((purpose) => purpose.pii_types.includes(piiType))
    .map((purpose) => purpose.key);
  const rows = [];
  const purposesSeen = new Set();
  for (const principal of principalsOf(applicationId)) {
    const states = currentStates(principal);
    for (const purposeKey of purposeKeys) {
      const event = states[purposeKey];
      if (!event) continue;
      rows.push(drillRow(principal, event));
      purposesSeen.add(purposeKey);
    }
  }
  return {
    pii_type: piiType,
    consents: countBy(rows, (row) => row.state === 'active'),
    purposes: purposesSeen.size,
    withdrawn: countBy(rows, (row) => row.state === 'withdrawn'),
    principals: pageOf(rows, page)
  };
}

export function searchPrincipals(applicationId, query) {
  const wanted = String(query || '').trim().toLowerCase();
  const results = [];
  for (const principal of db.principals) {
    if (applicationId && principal.application_id !== applicationId) continue;
    const haystack = `${principal.name} ${principal.external_user_id} ${principal.masked_email}`.toLowerCase();
    if (!haystack.includes(wanted)) continue;
    const states = currentStates(principal);
    const purposes = [];
    for (const [purposeKey, event] of Object.entries(states)) {
      purposes.push({ purpose_key: purposeKey, current: event.decision, granted_on: event.occurred_at });
    }
    results.push({
      id: principal.id, principal_id: principal.id, name: principal.name,
      masked_email: principal.masked_email, external_user_id: principal.external_user_id, purposes
    });
  }
  return results;
}

export function principalHistory(principalId) {
  const principal = db.principals.find((candidate) => candidate.id === principalId);
  if (!principal) return null;
  const history = [];
  for (const event of principal.events) {
    const purpose = purposesOf(principal.application_id).find((candidate) => candidate.key === event.purpose_key);
    history.push({
      decision: event.decision,
      purpose_key: event.purpose_key,
      items: purpose ? [...purpose.pii_types] : [],
      channel: event.channel,
      language: event.language,
      occurred_at: event.occurred_at,
      screen_id: event.screen_id,
      screen_version: event.screen_version
    });
  }
  history.reverse();
  return history;
}

function receiptDay(isoString) {
  return new Date(isoString).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

/** The receipt the Consent vault downloads, laid out as the server writes it. */
export function principalReceipt(principalId) {
  const principal = db.principals.find((candidate) => candidate.id === principalId);
  if (!principal) return null;
  const lines = [
    'CONSENT RECEIPT', `Issued ${receiptDay(new Date().toISOString())}`, '',
    `Person:      ${principal.name}`, `             ${principal.masked_email} · ${principal.external_user_id}`,
    `Application: ${applicationNameOf(principal.application_id)}`, '',
    'WHAT YOU WERE ASKED, AND WHAT YOU ANSWERED'
  ];
  for (const [purposeKey, event] of Object.entries(currentStates(principal))) {
    const purpose = purposesOf(principal.application_id).find((candidate) => candidate.key === purposeKey);
    const given = principal.events.find((entry) => entry.purpose_key === purposeKey && entry.decision === 'accepted');
    const notice = db.notices.find((candidate) => candidate.application_id === principal.application_id && candidate.purpose_key === purposeKey && candidate.version > 0);
    const source = given || event;
    lines.push('', `  ${purposeTitle(principal.application_id, purposeKey)}  [${event.decision.toUpperCase()}]`);
    lines.push(`    Data used:  ${purpose ? purpose.pii_types.join(', ') : '—'}`);
    lines.push(`    Kept for:   ${purpose?.retention_text || '—'}`);
    lines.push(`    Shown on:   ${source.screen_id ? `${source.screen_id} v${source.screen_version}` : '—'} · ${source.language}`);
    if (given) lines.push(`    Given:      ${receiptDay(given.occurred_at)}`);
    if (event.decision === 'withdrawn') lines.push(`    Withdrawn:  ${receiptDay(event.occurred_at)}`);
    if (notice) lines.push(`    Notice ${notice.code} — ${notice.title}`);
  }
  lines.push('', 'EVERY ACTION ON THIS RECORD');
  for (const event of principal.events) {
    lines.push(`  ${receiptDay(event.occurred_at)}  ${event.purpose_key}  ${event.decision}  via ${event.channel}${event.screen_id ? `  ${event.screen_id} v${event.screen_version}` : ''}`);
  }
  lines.push('', 'PROOF', '  Demo receipt: sample data, not signed. The real app signs each receipt.');
  return lines.join('\n');
}

// --- Analysis runs (story 5) --------------------------------------------------

const AGENTS = ['pii_discovery', 'ropa', 'third_party', 'security_safeguards', 'clause_to_control', 'consent_management', 'dpia', 'compliance_report'];

function activitiesWithRecipients(applicationId) {
  return countBy(db.activities, (activity) => activity.application_id === applicationId && activity.vendors.length > 0);
}

function runRecord({ applicationId, runId, label, daysAgoValue, status, supersededByRunId, supersededDaysAgo, report, warnings }) {
  const ingestedAt = daysAgo(daysAgoValue, 6, 40);
  const activatedAt = daysAgo(daysAgoValue, 6, 42);
  const application = db.applications.find((candidate) => candidate.id === applicationId);
  const coverage = dpiaCoverageOf(applicationId);
  return {
    run_id: runId,
    tenant_id: db.organization.id,
    application_id: applicationId,
    external_application_ref: application ? application.external_ref : null,
    run_label: label,
    status,
    requested_agents: [...AGENTS],
    bundle_checksum: `demo-sha256-${runId}`,
    bundle_size_bytes: 412000 + (daysAgoValue * 37),
    file_timestamps: {},
    counts: {
      pii_discovery: { pii_types: 22, orphans: 1 },
      // The app labels this count 'with recipients' (settings/agentSummary.js).
      ropa: { activities: coverage.total, cross_border: activitiesWithRecipients(applicationId) },
      third_party: { processors: report.processors, without_contract: report.without_contract, violations: report.vendor_violations },
      security_safeguards: { checks: report.checks },
      clause_to_control: { clauses: 81, total_controls: 20 },
      consent_management: { consents: report.purposes, notices: report.notices, without_notice: report.without_notice },
      dpia: { assessed: coverage.assessed, total: coverage.total, high_residual: coverage.high_residual },
      compliance_report: {
        compliance_score: report.compliance_score,
        open_violations: report.open_violations,
        high: report.high,
        incidents: report.open_violations
      }
    },
    warnings_count: warnings,
    errors_count: 0,
    ingested_at: ingestedAt,
    activated_at: activatedAt,
    superseded_at: supersededDaysAgo === null ? null : daysAgo(supersededDaysAgo, 6, 42),
    superseded_by: supersededByRunId,
    activation_note: status === 'active' ? 'Activated automatically after validation.' : '',
    ingested_by_api_key_id: null
  };
}

/** What the current run reports, counted from today's records. */
function currentReport(applicationId) {
  const checks = checksOf(applicationId);
  const vendors = db.vendors.filter((vendor) => vendor.application_id === applicationId);
  const notices = db.notices.filter((notice) => notice.application_id === applicationId);
  const purposes = purposesOf(applicationId).filter((purpose) => purpose.lawful_basis !== 'legitimate_use');
  let withoutNotice = 0;
  for (const purpose of purposes) {
    if (!notices.some((notice) => notice.purpose_key === purpose.key)) withoutNotice += 1;
  }
  let vendorViolations = 0;
  for (const finding of db.findings) {
    if (finding.application_id === applicationId && finding.vendor) vendorViolations += 1;
  }
  return {
    compliance_score: checks.score,
    open_violations: checks.fail,
    high: checks.high,
    checks: checks.total,
    processors: vendors.length,
    without_contract: countBy(vendors, (vendor) => vendor.contract_status === 'missing'),
    vendor_violations: vendorViolations,
    purposes: purposes.length,
    notices: notices.length,
    without_notice: withoutNotice
  };
}

function runsOf(applicationId) {
  const current = CURRENT_RUN[applicationId];
  const past = PAST_RUNS[applicationId] || [];
  const latest = currentReport(applicationId);
  const runs = [];
  for (let index = 0; index < past.length; index += 1) {
    const run = past[index];
    const next = index + 1 < past.length ? past[index + 1] : { run_id: current.run_id, days_ago: current.days_ago };
    runs.push(runRecord({
      applicationId,
      runId: run.run_id,
      label: run.label,
      daysAgoValue: run.days_ago,
      status: 'superseded',
      supersededByRunId: next.run_id,
      supersededDaysAgo: next.days_ago,
      // Older runs saw the same register; only the headline figures differ.
      report: { ...latest, compliance_score: run.compliance_score, open_violations: run.open_violations, high: run.high },
      warnings: 0
    }));
  }
  runs.push(runRecord({
    applicationId,
    runId: current.run_id,
    label: current.label,
    daysAgoValue: current.days_ago,
    status: 'active',
    supersededByRunId: null,
    supersededDaysAgo: null,
    report: latest,
    warnings: current.warnings
  }));
  return runs;
}

/** Newest first; '' or a missing filter means every application. */
export function listAnalysisRuns(applicationFilter) {
  const runs = [];
  for (const application of db.applications) {
    if (applicationFilter && application.id !== applicationFilter) continue;
    if (!CURRENT_RUN[application.id]) continue;
    runs.push(...runsOf(application.id));
  }
  runs.sort((first, second) => second.ingested_at.localeCompare(first.ingested_at));
  return runs;
}

// --- AI usage ------------------------------------------------------------------

function generationCost(generation) {
  const usd = (generation.input_tokens * AI_RATES.input_per_m_usd + generation.output_tokens * AI_RATES.output_per_m_usd) / 1000000;
  return { usd, inr: usd * AI_RATES.usd_to_inr };
}

function useCost(use) {
  const ratePer1k = use.kind === 'speech' ? TRANSLATION_RATES.speech_inr_per_1k : TRANSLATION_RATES.translation_inr_per_1k;
  return (use.characters / 1000) * ratePer1k;
}

function emptyTotals() {
  return { calls: 0, generations: 0, input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, cost_usd: 0, cost_inr: 0 };
}

function addGeneration(totals, generation) {
  const cost = generationCost(generation);
  totals.calls += generation.attempts;
  totals.generations += 1;
  totals.input_tokens += generation.input_tokens;
  totals.output_tokens += generation.output_tokens;
  totals.cost_usd += cost.usd;
  totals.cost_inr += cost.inr;
}

function emptyUseTotals() {
  return { operations: 0, requests: 0, characters: 0, cost_inr: 0 };
}

function addUse(totals, use) {
  totals.operations += 1;
  totals.requests += use.requests;
  totals.characters += use.characters;
  totals.cost_inr += useCost(use);
}

function userNameOf(userId) {
  const user = db.users.find((candidate) => candidate.id === userId);
  return user ? user.name : '';
}

function purposeTitleAnyApp(applicationId, purposeKey) {
  const purpose = db.purposes.find((candidate) => candidate.application_id === applicationId && candidate.key === purposeKey);
  return purpose ? purpose.title : (POLICY_TITLES[purposeKey] || purposeKey);
}

function noticeCodeOf(applicationId, purposeKey) {
  const notice = db.notices.find((candidate) => candidate.application_id === applicationId && candidate.purpose_key === purposeKey);
  return notice ? notice.code : null;
}

export function aiUsageReport() {
  const thisMonthStart = new Date();
  thisMonthStart.setDate(1);
  thisMonthStart.setHours(0, 0, 0, 0);
  const isThisMonth = (days) => new Date(daysAgo(days)).getTime() >= thisMonthStart.getTime();

  const allTime = emptyTotals();
  const thisMonth = emptyTotals();
  const byUser = new Map();
  const byNotice = new Map();
  const recent = [];

  for (const generation of db.aiGenerations) {
    addGeneration(allTime, generation);
    if (isThisMonth(generation.days)) addGeneration(thisMonth, generation);

    if (!byUser.has(generation.user)) byUser.set(generation.user, { ...emptyTotals(), user_id: generation.user, name: userNameOf(generation.user) });
    addGeneration(byUser.get(generation.user), generation);

    const noticeKey = `${generation.application_id}|${generation.purpose_key}`;
    if (!byNotice.has(noticeKey)) {
      byNotice.set(noticeKey, {
        ...emptyTotals(),
        application_id: generation.application_id,
        purpose_key: generation.purpose_key,
        purpose_title: purposeTitleAnyApp(generation.application_id, generation.purpose_key),
        application_name: applicationNameOf(generation.application_id),
        notice_code: noticeCodeOf(generation.application_id, generation.purpose_key)
      });
    }
    addGeneration(byNotice.get(noticeKey), generation);

    const cost = generationCost(generation);
    recent.push({
      generation_id: generation.id,
      created_at: daysAgo(generation.days, 15, 20),
      user_id: generation.user,
      name: userNameOf(generation.user),
      application_id: generation.application_id,
      application_name: applicationNameOf(generation.application_id),
      purpose_key: generation.purpose_key,
      purpose_title: purposeTitleAnyApp(generation.application_id, generation.purpose_key),
      model: AI_RATES.model,
      attempts: generation.attempts,
      outcome: generation.outcome,
      input_tokens: generation.input_tokens,
      output_tokens: generation.output_tokens,
      cost_usd: cost.usd,
      cost_inr: cost.inr
    });
  }
  recent.sort((first, second) => second.created_at.localeCompare(first.created_at));

  const useAllTime = emptyUseTotals();
  const useThisMonth = emptyUseTotals();
  const byFeature = new Map();
  const byLanguage = new Map();
  const recentUses = [];
  for (const use of db.translationUses) {
    addUse(useAllTime, use);
    if (isThisMonth(use.days)) addUse(useThisMonth, use);

    if (!byFeature.has(use.feature)) byFeature.set(use.feature, { feature: use.feature, kind: use.kind, ...emptyUseTotals() });
    addUse(byFeature.get(use.feature), use);

    // A use covers several languages: its characters and cost are shared out evenly.
    for (const language of use.languages) {
      if (!byLanguage.has(language)) byLanguage.set(language, { language, requests: 0, characters: 0, cost_inr: 0 });
      const entry = byLanguage.get(language);
      entry.requests += use.requests / use.languages.length;
      entry.characters += use.characters / use.languages.length;
      entry.cost_inr += useCost(use) / use.languages.length;
    }

    const notice = db.notices.find((candidate) => candidate.code === use.ref_code);
    const screen = db.screens.find((candidate) => candidate.display_id === use.ref_code);
    recentUses.push({
      id: use.id,
      created_at: daysAgo(use.days, 12, 10),
      feature: use.feature,
      kind: use.kind,
      name: userNameOf(use.user),
      application_name: applicationNameOf(use.application_id),
      ref_code: use.ref_code,
      ref_title: notice ? notice.title : (screen ? screen.name[0].en : (POLICY_TITLES[use.ref_code] || '')),
      languages: [...use.languages],
      requests: use.requests,
      characters: use.characters,
      cost_inr: useCost(use)
    });
  }
  recentUses.sort((first, second) => second.created_at.localeCompare(first.created_at));
  const languages = [...byLanguage.values()].map((entry) => ({
    ...entry, requests: Math.round(entry.requests), characters: Math.round(entry.characters)
  }));

  return {
    all_time: allTime,
    this_month: thisMonth,
    by_user: [...byUser.values()],
    by_notice: [...byNotice.values()],
    recent,
    rates: { ...AI_RATES },
    sarvam: {
      all_time: useAllTime,
      this_month: useThisMonth,
      by_feature: [...byFeature.values()],
      by_language: languages,
      recent: recentUses,
      rates: { ...TRANSLATION_RATES }
    },
    combined: {
      this_month_inr: thisMonth.cost_inr + useThisMonth.cost_inr,
      all_time_inr: allTime.cost_inr + useAllTime.cost_inr
    }
  };
}

// Checks on the demo data: every id points at a record that exists, every
// total on the first screen matches the records behind it, and the five
// demo stories hold from start to end.
import { beforeEach, describe, expect, it } from 'vitest';
import { CLAUSES } from '@/fixtures/clauses.js';
import { ALL_PII } from '@/fixtures/pii.js';
import { formatClause } from '@/lib/formatClause.js';
import { normalizePurposeKey } from '@/lib/purposeKey.js';
import { resetDatabase } from '@/demo/db.js';
import { APP_STORE, APP_REWARDS, APP_SELLER } from '@/demo/data/company.js';
import { DPIA_GROUPS, PAST_RUNS, CURRENT_RUN } from '@/demo/data/analysis.js';
import { buildMonitorPage } from '@/demo/pages/monitorPage.js';
import { buildVendorsPage } from '@/demo/pages/vendorsPage.js';
import {
  buildShell, buildDsarPage, buildRcaPage, buildRopaPage, buildNoticesPage, buildClausesPage
} from '@/demo/pages/otherPages.js';
import { consentSummary, listAnalysisRuns, purposePrincipals } from '@/demo/pages/reports.js';
import { noticeBlockers, openFindingsOf, checksOf } from '@/demo/pages/shared.js';
import { translateNoticeBody } from '@/demo/writer.js';
import { translatePolicyBody } from '@/demo/policyWriter.js';
import { policyFacts } from '@/demo/policyFacts.js';

const APPLICATIONS = [APP_STORE, APP_REWARDS, APP_SELLER];
let db;

beforeEach(() => {
  db = resetDatabase();
});

// Every clause label in the app's own clause library, as the app writes it.
function libraryClauses() {
  const labels = new Set();
  for (const chapter of CLAUSES.chapters) {
    for (const row of chapter.rows) labels.add(formatClause(row.clause));
  }
  return labels;
}

describe('every id points at a record that exists', () => {
  it('users named on approvals, triage and the audit log exist', () => {
    const userIds = new Set(db.users.map((user) => user.id));
    for (const notice of db.notices) {
      if (notice.approval.requested_by) expect(userIds.has(notice.approval.requested_by)).toBe(true);
      if (notice.approval.approved_by) expect(userIds.has(notice.approval.approved_by)).toBe(true);
    }
    for (const screen of db.screens) {
      if (screen.approval.requested_by) expect(userIds.has(screen.approval.requested_by)).toBe(true);
      if (screen.approval.approved_by) expect(userIds.has(screen.approval.approved_by)).toBe(true);
    }
    for (const finding of db.findings) {
      if (finding.triage.updated_by) expect(userIds.has(finding.triage.updated_by)).toBe(true);
    }
    for (const entry of db.auditEntries) {
      if (entry.actor.user_id) expect(userIds.has(entry.actor.user_id)).toBe(true);
    }
  });

  it('activities point at purposes and vendors of their own application', () => {
    for (const activity of db.activities) {
      const purpose = db.purposes.find((candidate) => candidate.key === activity.purpose_key && candidate.application_id === activity.application_id);
      expect(purpose, `${activity.activity} → ${activity.purpose_key}`).toBeTruthy();
      for (const code of activity.vendors) {
        const vendor = db.vendors.find((candidate) => candidate.code === code);
        expect(vendor, `${activity.activity} → ${code}`).toBeTruthy();
        expect(vendor.application_id).toBe(activity.application_id);
      }
    }
  });

  it('findings point at activities and vendors of their own application', () => {
    for (const finding of db.findings) {
      const activity = db.activities.find((candidate) => candidate.activity_id === finding.activity_id);
      expect(activity, finding.incident_id).toBeTruthy();
      expect(activity.application_id).toBe(finding.application_id);
      if (finding.vendor) {
        const vendor = db.vendors.find((candidate) => candidate.code === finding.vendor);
        expect(vendor, finding.incident_id).toBeTruthy();
        expect(vendor.application_id).toBe(finding.application_id);
      }
    }
  });

  it('ids shown on screens are unique', () => {
    const lists = {
      violations: db.findings.map((finding) => finding.violation_id),
      incidents: db.findings.map((finding) => finding.incident_id),
      refs: db.findings.map((finding) => finding.incident_ref),
      vendors: db.vendors.map((vendor) => vendor.code),
      notices: db.notices.map((notice) => notice.code),
      screens: db.screens.map((screen) => screen.display_id),
      requests: db.requests.map((request) => request.code)
    };
    for (const [name, ids] of Object.entries(lists)) {
      expect(new Set(ids).size, name).toBe(ids.length);
    }
  });

  it('every clause quoted in the data is in the app\'s own clause library', () => {
    const library = libraryClauses();
    for (const finding of db.findings) {
      for (const clause of finding.clauses) expect(library.has(formatClause(clause)), `${finding.incident_id} ${clause}`).toBe(true);
    }
    for (const activity of db.activities) {
      for (const clause of activity.clauses) expect(library.has(formatClause(clause)), `${activity.activity} ${clause}`).toBe(true);
    }
  });

  it('every PII code is in the app\'s PII catalogue', () => {
    const catalogue = new Set(ALL_PII);
    const used = [];
    for (const purpose of db.purposes) used.push(...purpose.pii_types);
    for (const activity of db.activities) used.push(...activity.pii);
    for (const vendor of db.vendors) used.push(...vendor.pii);
    for (const finding of db.findings) used.push(...finding.pii);
    for (const code of used) expect(catalogue.has(code), code).toBe(true);
  });

  it('notices, screens and consent records point at purposes, notices and screen versions that exist', () => {
    for (const notice of db.notices) {
      const purpose = db.purposes.find((candidate) => candidate.application_id === notice.application_id
        && normalizePurposeKey(candidate.key) === normalizePurposeKey(notice.purpose_key));
      expect(purpose, notice.code).toBeTruthy();
    }
    for (const screen of db.screens) {
      for (const block of screen.purpose_blocks.en) {
        expect(db.purposes.some((purpose) => purpose.application_id === screen.application_id && purpose.key === block.purpose_key)).toBe(true);
        if (block.notice_id) {
          const notice = db.notices.find((candidate) => candidate.id === block.notice_id);
          expect(notice && notice.version > 0, `${screen.display_id} → ${block.notice_id}`).toBe(true);
        }
      }
    }
    for (const principal of db.principals) {
      for (const event of principal.events) {
        expect(db.purposes.some((purpose) => purpose.application_id === principal.application_id && purpose.key === event.purpose_key)).toBe(true);
        if (!event.screen_id) continue;
        const screen = db.screens.find((candidate) => candidate.display_id === event.screen_id);
        expect(screen, event.screen_id).toBeTruthy();
        expect(screen.application_id).toBe(principal.application_id);
        expect(event.screen_version).toBeLessThanOrEqual(screen.version);
        // A consent given on a screen happened after that screen went live.
        const firstPublished = screen.versions[0]?.published_at;
        if (event.screen_version === screen.version && firstPublished && screen.version === 1) {
          expect(new Date(event.occurred_at).getTime()).toBeGreaterThan(new Date(firstPublished).getTime());
        }
      }
    }
  });

  it('every consent screen is a banner with its preference centre', () => {
    const banners = db.screens.filter((screen) => screen.widget_type === 'banner');
    expect(db.screens).toHaveLength(banners.length * 2);
    for (const banner of banners) {
      const pair = db.screens.filter((screen) => screen.group_id === banner.group_id);
      expect(pair.map((screen) => screen.widget_type)).toEqual(['banner', 'prefcenter']);
      expect(pair[1].purpose_blocks).toEqual(banner.purpose_blocks);
    }
  });

  it('uses without consent have a clause and are never asked for on a screen', () => {
    for (const applicationId of APPLICATIONS) {
      const uses = db.purposes.filter((purpose) => purpose.application_id === applicationId && purpose.lawful_basis === 'legitimate_use');
      expect(uses.length).toBeGreaterThan(0);
      for (const use of uses) {
        expect(use.legitimate_use_clause).toMatch(/^7\([a-i]\)$/);
        expect(db.screens.some((screen) => screen.purpose_blocks.en.some((block) => block.purpose_key === use.key)), use.key).toBe(false);
      }
    }
  });

  it('DSAR purposes and DPIA activities exist in the request\'s application', () => {
    for (const request of db.requests) {
      for (const key of request.purposes) {
        expect(db.purposes.some((purpose) => purpose.application_id === request.application_id && purpose.key === key), `${request.code} ${key}`).toBe(true);
      }
    }
    for (const applicationId of APPLICATIONS) {
      for (const group of DPIA_GROUPS[applicationId]) {
        for (const entry of group.activities) {
          const activity = db.activities.find((candidate) => candidate.activity_id === entry.activity_id);
          expect(activity && activity.application_id === applicationId, entry.activity_id).toBe(true);
        }
      }
    }
  });

  it('links between screens open a record that exists', () => {
    for (const applicationId of APPLICATIONS) {
      const incidents = buildRcaPage(applicationId).incidents;
      // Vendor desk → Root cause (?q=<violation ref>)
      for (const vendor of buildVendorsPage(applicationId).vendors) {
        for (const ref of vendor.violation_refs) {
          expect(incidents.some((incident) => incident.violation_ref === ref), `${vendor.id} → ${ref}`).toBe(true);
        }
      }
      // Monitor violation sheet → Root cause (?q=<violation ref>)
      for (const violation of buildMonitorPage(applicationId).violations) {
        expect(incidents.some((incident) => incident.violation_ref === violation.ref), violation.id).toBe(true);
      }
      // Notice design gap → RoPA record
      const ropaIds = new Set(buildRopaPage(applicationId).records.map((record) => record.id));
      for (const gap of buildNoticesPage(applicationId).needs_design) {
        expect(ropaIds.has(gap.ropa), gap.key).toBe(true);
      }
    }
    // Clause links: every control id on a clause row is in the control library.
    const clausesPage = buildClausesPage();
    for (const chapter of clausesPage.clauses.chapters) {
      for (const row of chapter.rows) {
        for (const controlId of row.controls) expect(clausesPage.controls[controlId], controlId).toBeTruthy();
      }
    }
  });
});

describe('the totals on the first screen match the lists behind them', () => {
  for (const applicationId of APPLICATIONS) {
    it(`Monitor and the sidebar agree with the records (${applicationId})`, () => {
      const monitor = buildMonitorPage(applicationId);
      const shell = buildShell(applicationId);
      const rca = buildRcaPage(applicationId);
      const vendors = buildVendorsPage(applicationId);
      const dsar = buildDsarPage(applicationId);
      const kpi = (key) => monitor.kpis.find((candidate) => candidate.key === key);

      // Open violations = incidents not resolved or dismissed in Root cause.
      const openIncidents = rca.incidents.filter((incident) => !['resolved', 'dismissed'].includes(incident.triage.status));
      expect(monitor.violations.length).toBe(openIncidents.length);
      expect(shell.counts.rca).toBe(openIncidents.length);

      // Compliance score and graph validation are the same checks.
      const validation = monitor.graph_validation;
      expect(validation.pass + validation.review + validation.fail).toBe(validation.total);
      expect(validation.fail).toBe(monitor.violations.length);
      expect(kpi('score').value).toBe(String(Math.round((100 * validation.pass) / validation.total)));
      expect(kpi('score').sub).toContain(`${validation.pass} of ${validation.total} checks`);

      // DPIA coverage counts the DPIA activities and the RoPA register.
      const dpiaActivities = monitor.dpia.reduce((total, group) => total + group.activities.length, 0);
      expect(kpi('dpia').value).toBe(String(dpiaActivities));
      expect(kpi('dpia').unit).toBe(`/${buildRopaPage(applicationId).records.length}`);

      // Vendors panel = the vendor register's own counts.
      expect(monitor.vendors.missing).toBe(vendors.counts.missing);
      expect(monitor.vendors.active).toBe(vendors.counts.active);
      expect(monitor.vendors.in_progress + monitor.vendors.expiring + monitor.vendors.missing + monitor.vendors.active).toBe(vendors.vendors.length);
      expect(shell.counts.vendors).toBe(vendors.vendors.filter((vendor) => vendor.bucket.includes('attention')).length);

      // Notices panel = notices and purposes.
      const notices = db.notices.filter((notice) => notice.application_id === applicationId);
      const published = notices.filter((notice) => notice.version > 0);
      const passing = published.filter((notice) => noticeBlockers(notice).length === 0);
      expect(monitor.notices.published).toBe(published.length);
      expect(monitor.notices.checks).toBe(`${passing.length}/${published.length}`);
      expect(monitor.notices.without_notice).toBe(buildNoticesPage(applicationId).needs_design.length);
      expect(shell.counts.notices).toBe(monitor.notices.without_notice);

      // DSAR badge = requests not answered yet.
      expect(shell.counts.dsar).toBe(dsar.requests.filter((request) => request.bucket !== 'responded').length);
    });

    it(`the consent vault totals add up (${applicationId})`, () => {
      const summary = consentSummary(applicationId);
      let total = 0;
      for (const purpose of summary.purposes) {
        total += purpose.count;
        const drill = purposePrincipals(applicationId, purpose.purpose_key);
        expect(drill.active).toBe(purpose.count);
        expect(drill.withdrawn).toBe(purpose.withdrawn);
      }
      expect(summary.total_consents).toBe(total);
    });
  }

  it('the latest analysis run reports what Monitor shows', () => {
    for (const applicationId of APPLICATIONS) {
      const latest = listAnalysisRuns(applicationId).find((run) => run.status === 'active');
      const checks = checksOf(applicationId);
      expect(latest.counts.compliance_report.open_violations).toBe(checks.fail);
      expect(latest.counts.compliance_report.compliance_score).toBe(checks.score);
      expect(latest.run_id).toBe(CURRENT_RUN[applicationId].run_id);
    }
  });
});

describe('the five demo stories', () => {
  it('story 1: sign-up sends data to the CRM vendor with no consent check, and Root cause shows the broken step and the fix', () => {
    const finding = db.findings.find((candidate) => candidate.incident_id === 'INC-2026-001');
    expect(finding.severity).toBe('high');
    const activity = db.activities.find((candidate) => candidate.activity_id === finding.activity_id);
    expect(activity.purpose_key).toBe('account_signup');
    const broken = finding.trace.filter((step) => step.broken);
    expect(broken).toHaveLength(1);
    expect(broken[0].caption).toMatch(/consent/i);
    expect(finding.trace[finding.trace.length - 1].kind).toBe('processor');
    expect(finding.plan.length).toBeGreaterThan(0);
    expect(finding.analysis.some((row) => row.root)).toBe(true);
    // The two demo violations lead Monitor, and nobody has a marketing consent.
    expect(buildMonitorPage(APP_STORE).violations.slice(0, 2).map((row) => row.id)).toEqual(['V-2026-014', 'V-2026-015']);
    expect(consentSummary(APP_STORE).purposes.some((purpose) => purpose.purpose_key === 'festive_offers')).toBe(false);
  });

  it('story 2: one request is overdue and two are close to their deadline, with data located and a draft', () => {
    const requests = buildDsarPage(APP_STORE).requests;
    const overdue = requests.filter((request) => request.bucket === 'overdue');
    expect(overdue).toHaveLength(1);
    expect(overdue[0].located.length).toBeGreaterThan(0);
    expect(overdue[0].draft).toBeTruthy();
    expect(overdue[0].allowed_transitions).toContain('responded');
    const dueSoon = requests.filter((request) => request.bucket === 'open' && /^due in [0-6]d$/.test(request.due));
    expect(dueSoon).toHaveLength(2);
    for (const request of dueSoon) expect(request.draft).toBeTruthy();
  });

  it('every request says what the person asked for, in English too', () => {
    for (const applicationId of APPLICATIONS) {
      for (const request of buildDsarPage(applicationId).requests) {
        expect(request.message || request.transcription, request.id).toBeTruthy();
        if (request.lang !== 'en') expect(request.message_en, request.id).toBeTruthy();
      }
    }
  });

  it('story 3: an active vendor gets personal data with no contract and links to the story 1 violation', () => {
    const vendor = buildVendorsPage(APP_STORE).vendors.find((candidate) => candidate.id === 'VND-001');
    expect(vendor.status).toBe('missing');
    expect(vendor.pii.length).toBeGreaterThan(0);
    expect(vendor.via).toContain('FestiveSaleCampaign');
    const storyOne = db.findings.find((candidate) => candidate.incident_id === 'INC-2026-001');
    expect(vendor.violation_refs).toContain(storyOne.violation_ref);
    expect(buildMonitorPage(APP_STORE).vendors.missing).toBe(1);
  });

  it('story 4: exactly one published notice lacks a required element, and its improved version passes', () => {
    const published = db.notices.filter((notice) => notice.version > 0);
    const failing = published.filter((notice) => noticeBlockers(notice).length > 0);
    expect(failing.map((notice) => notice.code)).toEqual(['NTC-002']);
    expect(noticeBlockers(failing[0]).map((blocker) => blocker.id)).toEqual(['N6']);
    const improved = { ...failing[0], body_by_language: failing[0].generated.original.body_by_language };
    expect(noticeBlockers(improved)).toHaveLength(0);
  });

  it('story 5: open violations fall and the compliance score rises over the last 6 months', () => {
    const runs = listAnalysisRuns(APP_STORE).slice().reverse();
    expect(runs).toHaveLength(PAST_RUNS[APP_STORE].length + 1);
    expect(runs[0].ingested_at < runs[runs.length - 1].ingested_at).toBe(true);
    for (let index = 1; index < runs.length; index += 1) {
      const before = runs[index - 1].counts.compliance_report;
      const after = runs[index].counts.compliance_report;
      expect(after.open_violations).toBeLessThan(before.open_violations);
      expect(after.compliance_score).toBeGreaterThan(before.compliance_score);
    }
    const oldestDaysAgo = (Date.now() - new Date(runs[0].ingested_at).getTime()) / (24 * 60 * 60 * 1000);
    expect(oldestDaysAgo).toBeGreaterThan(120);
    expect(oldestDaysAgo).toBeLessThan(190);
  });
});

describe('every application shows a mix of issues', () => {
  for (const applicationId of APPLICATIONS) {
    it(`two or more high issues, all three kinds, each with a root cause and a fix (${applicationId})`, () => {
      const open = openFindingsOf(applicationId);
      expect(open.filter((finding) => finding.severity === 'high').length).toBeGreaterThanOrEqual(2);
      expect(new Set(open.map((finding) => finding.kind))).toEqual(new Set(['Violation', 'Breach', 'Rights gap']));
      for (const finding of open) {
        expect(finding.trace.filter((step) => step.broken), finding.incident_id).toHaveLength(1);
        expect(finding.analysis.filter((row) => row.root), finding.incident_id).toHaveLength(1);
        expect(finding.plan.length, finding.incident_id).toBeGreaterThan(0);
      }
      const controls = buildClausesPage().controls;
      for (const finding of open) for (const step of finding.plan) expect(controls[step.control], step.control).toBeTruthy();
      const runs = listAnalysisRuns(applicationId).slice().reverse().map((run) => run.counts.compliance_report);
      for (let index = 1; index < runs.length; index += 1) {
        expect(runs[index].open_violations).toBeLessThan(runs[index - 1].open_violations);
        expect(runs[index].compliance_score).toBeGreaterThan(runs[index - 1].compliance_score);
      }
    });
  }
});

describe('dates are fresh and readable', () => {
  it('no stored date is invalid', () => {
    const dates = [];
    for (const request of db.requests) dates.push(request.received_on, request.due_on);
    for (const finding of db.findings) dates.push(finding.detected_on);
    for (const notice of db.notices) for (const version of notice.versions) dates.push(version.published_at);
    for (const entry of db.auditEntries) dates.push(entry.timestamp);
    for (const date of dates) expect(Number.isNaN(new Date(date).getTime()), String(date)).toBe(false);
  });

  it('the overdue request is overdue whatever today is', () => {
    const overdue = db.requests.find((request) => request.code === 'DSAR-2026-118');
    expect(new Date(overdue.due_on).getTime()).toBeLessThan(Date.now());
  });

  it('prepared Hindi and Bengali texts translate, unknown text does not', () => {
    const notice = db.notices.find((candidate) => candidate.code === 'NTC-002');
    expect(translateNoticeBody(notice.body_by_language.en, 'hi')).toBe(notice.body_by_language.hi);
    expect(translateNoticeBody(notice.generated.original.body_by_language.en, 'bn')).toBe(notice.generated.original.body_by_language.bn);
    expect(translateNoticeBody('A sentence nobody wrote a translation for.', 'hi')).toBeNull();
  });

  it('policy texts exist in every language listed, and their translations are whole', () => {
    for (const document of db.policies) {
      if (!document.enabled || document.kind === 'legitimate_uses') continue;
      const facts = policyFacts(document, db);
      for (const language of document.languages) {
        const text = document.body_by_language[language];
        expect(text, `${document.application_id} ${document.kind} ${language}`).toBeTruthy();
        expect(text).not.toMatch(/undefined|null/);
        if (document.version > 0) expect(text).not.toContain('[[');
        // Translating the English, blanks filled in, gives the stored translation.
        if (language !== 'en') expect(translatePolicyBody(document.kind, facts, document.body_by_language.en, language)).toBe(text);
      }
      expect(translatePolicyBody(document.kind, facts, 'A line nobody translated.', 'hi')).toBeNull();
    }
  });

  it('no list is empty and no list is long', () => {
    for (const applicationId of APPLICATIONS) {
      expect(buildRopaPage(applicationId).records.length).toBeGreaterThan(0);
      expect(buildVendorsPage(applicationId).vendors.length).toBeGreaterThan(0);
      expect(buildRcaPage(applicationId).incidents.length).toBeGreaterThan(0);
      expect(buildDsarPage(applicationId).requests.length).toBeGreaterThan(0);
      expect(openFindingsOf(applicationId).length).toBeLessThanOrEqual(15);
    }
    expect(db.requests.length).toBeLessThanOrEqual(15);
    expect(db.vendors.length).toBeLessThanOrEqual(15);
  });
});

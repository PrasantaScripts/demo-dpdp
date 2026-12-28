// The remaining /ui/* page payloads: the sidebar shell, DSAR desk, Root
// cause, RoPA register, Clause ↔ Control, Notice design and Consent manager.
import { CLAUSES, CONTROLS } from '@/fixtures/clauses.js';
import { db } from '../db.js';
import { CURRENT_RUN } from '../data/analysis.js';
import { DSAR_DESK_TEXT } from '../data/requests.js';
import { BRAND_ACCENTS } from '../data/consentScreens.js';
import { PAGE_TEXT } from '../data/templates.js';
import { dayString } from '../dates.js';
import {
  activitiesOf, activityName, applicationNameOf, calendarDaysUntil, countBy, findingsOf,
  isoDay, noticesOf, openFindingsOf, purposesWithoutNotice, vendorsOf
} from './shared.js';
import { vendorCounts, vendorRowsOf } from './vendorsPage.js';

// --- Shell (sidebar counts and the lineage graph chip) ----------------------

const SCREENS_NOT_LIVE = ['draft', 'pending_approval', 'approved'];
const CLOSED_REQUESTS = ['responded', 'rejected'];

export function buildShell(applicationId) {
  const run = CURRENT_RUN[applicationId];
  const screens = db.screens.filter((screen) => screen.application_id === applicationId);
  const requests = db.requests.filter((request) => request.application_id === applicationId);
  return {
    counts: {
      dsar: countBy(requests, (request) => !CLOSED_REQUESTS.includes(request.status)),
      // A banner and its preference centre are one screen to the reader.
      screens: countBy(screens, (screen) => screen.widget_type === 'banner' && SCREENS_NOT_LIVE.includes(screen.status)),
      notices: purposesWithoutNotice(applicationId).length,
      vendors: vendorCounts(vendorRowsOf(applicationId)).attention,
      rca: openFindingsOf(applicationId).length
    },
    graph: {
      graph_nodes: null,
      graph_edges: null,
      scanned_on: dayString(-run.days_ago),
      run_id: run.run_id,
      run_status: 'active'
    }
  };
}

// --- DSAR desk ---------------------------------------------------------------

// The personal data an access request is about (the app's own list).
const PERSON_PII = ['EmailAddress', 'Name', 'Password', 'PhoneNumber', 'PostalAddress', 'GeoLocation', 'PaymentCardInfo'];

const SOURCE_LABELS = {
  web_form: 'via Web form',
  email: 'via Email',
  in_app: 'via In-app',
  voice: 'via Voice line',
  admin: 'logged by an admin'
};

const LANGUAGE_TAGS = { hi: 'हिन्दी', bn: 'বাংলা' };

// Which status a request may move to next (the server's state machine).
const NEXT_STATUSES = {
  new: ['in_progress', 'rejected'],
  in_progress: ['responded', 'rejected'],
  overdue: ['responded'],
  responded: [],
  rejected: []
};

export function allowedTransitions(status) {
  return [...(NEXT_STATUSES[status] || [])];
}

/** Where the person's data sits: every activity holding person-level data. */
function locatedData(applicationId) {
  const located = [];
  for (const activity of activitiesOf(applicationId)) {
    const personData = activity.pii.filter((item) => PERSON_PII.includes(item));
    if (personData.length === 0) continue;
    const recipients = [];
    for (const vendor of vendorsOf(applicationId)) {
      if (activity.vendors.includes(vendor.code)) recipients.push(`${vendor.name} (${vendor.category})`);
    }
    located.push({
      activity: activity.activity,
      stores: activity.stores.join('; '),
      pii: personData,
      shared: recipients.length ? `shared with: ${recipients.join('; ')}` : null
    });
  }
  return located;
}

function requestRow(request) {
  const closed = CLOSED_REQUESTS.includes(request.status);
  const daysLeft = calendarDaysUntil(request.due_on);
  let bucket = 'open';
  if (closed) bucket = 'responded';
  else if (daysLeft < 0 || request.status === 'overdue') bucket = 'overdue';

  let due;
  if (request.status === 'rejected') due = 'rejected';
  else if (closed) due = `responded ${isoDay(request.responded_at || request.updated_at)}`;
  else if (bucket === 'overdue') due = `overdue by ${Math.max(1, -daysLeft)}d`;
  else due = `due in ${daysLeft}d`;

  const tags = [];
  if (request.audio_key) tags.push('audio');
  if (LANGUAGE_TAGS[request.language]) tags.push(LANGUAGE_TAGS[request.language]);

  const located = locatedData(request.application_id);
  const showLocated = request.type === 'Access' && !closed && located.length > 0;

  return {
    id: request.code,
    record_id: request.record_id,
    allowed_transitions: allowedTransitions(request.status),
    name: request.principal_name,
    type: request.type,
    app: applicationNameOf(request.application_id),
    channel: request.channel_label || SOURCE_LABELS[request.source] || '',
    received: isoDay(request.received_on),
    status: bucket === 'overdue' ? 'overdue' : request.status,
    due,
    tags,
    lang: request.language,
    bucket,
    audio: request.audio_key
      ? { title: 'Original voice request', lang: LANGUAGE_TAGS[request.language] || 'English', length: '0:24', note: 'Sample placeholder — not a real recording.' }
      : null,
    step: request.step || 0,
    transcription_label: request.transcription ? 'TRANSCRIPTION' : null,
    transcription: request.transcription || null,
    message: request.message || null,
    message_en: request.message_en || null,
    note: request.note || '',
    located: showLocated ? located : [],
    located_note: showLocated ? `${located.length} processing activities hold data in scope. Resolved from the live lineage graph.` : null,
    draft: request.response_draft || null
  };
}

export function buildDsarPage(applicationId) {
  const requests = db.requests
    .filter((request) => request.application_id === applicationId)
    .sort((first, second) => second.received_on.localeCompare(first.received_on));
  const rows = requests.map(requestRow);
  return {
    ...DSAR_DESK_TEXT,
    requests: rows,
    counts: {
      open: countBy(rows, (row) => row.bucket === 'open'),
      overdue: countBy(rows, (row) => row.bucket === 'overdue'),
      responded: countBy(rows, (row) => row.bucket === 'responded'),
      all: rows.length
    }
  };
}

// --- Root cause ----------------------------------------------------------------

export function incidentRow(finding) {
  return {
    id: finding.incident_id,
    ref: finding.incident_ref,
    application_id: finding.application_id,
    triage: { ...finding.triage },
    violation_ref: finding.violation_ref,
    title: finding.title,
    severity: finding.severity,
    kind: finding.kind,
    app: applicationNameOf(finding.application_id),
    status_line: finding.status_line,
    side_line: `${finding.kind} · ${finding.status_line}`,
    detected: `detected ${isoDay(finding.detected_on)} · reported by ${finding.reported_by}`,
    clauses: [...finding.clauses],
    principals: finding.principals,
    pii: [...finding.pii],
    trace: finding.trace,
    lineages: finding.lineages,
    code_paths: finding.code_paths,
    analysis: finding.analysis,
    plan: finding.plan
  };
}

export function buildRcaPage(applicationId) {
  return {
    crumb: PAGE_TEXT.rcaCrumb,
    incidents: findingsOf(applicationId).map(incidentRow)
  };
}

// --- RoPA register --------------------------------------------------------------

/** A purpose counts as covered once any notice (draft or published) exists for it. */
function hasNotice(applicationId, purposeKey) {
  return noticesOf(applicationId).some((notice) => notice.purpose_key === purposeKey);
}

export function buildRopaPage(applicationId) {
  const appName = applicationNameOf(applicationId);
  const records = [];
  const activities = activitiesOf(applicationId);
  for (let index = 0; index < activities.length; index += 1) {
    const activity = activities[index];
    const linked = hasNotice(applicationId, activity.purpose_key);
    const recipientNames = [];
    for (const vendor of vendorsOf(applicationId)) {
      if (activity.vendors.includes(vendor.code)) recipientNames.push(vendor.name);
    }
    records.push({
      id: `ROPA-${String(index + 1).padStart(3, '0')}`,
      activity_id: activity.activity_id,
      activity: activity.activity,
      stores: activity.stores.join('; '),
      pii_count: activity.pii.length,
      transfers: activity.transfers,
      notice: linked ? 'linked' : 'notice gap',
      app: appName,
      purpose: activity.description,
      legal_basis: activity.legal_basis,
      notice_pill: linked ? 'linked' : 'missing — gap',
      children: activity.children,
      children_flags: [...activity.children_flags],
      registered: dayString(-activity.registered),
      source: 'lineage-graph (read-only static analysis)',
      pii: [...activity.pii],
      clauses: [...activity.clauses],
      recipients: recipientNames.length ? `${recipientNames.join('; ')}.` : 'No third-party recipients identified on this activity.',
      dsar_support: {},
      retention: ''
    });
  }
  return { crumb: PAGE_TEXT.ropaCrumb, records };
}

/** The RoPA id an activity gets on the register (its position). */
export function ropaIdOf(applicationId, activityId) {
  const activities = activitiesOf(applicationId);
  const index = activities.findIndex((activity) => activity.activity_id === activityId);
  return index < 0 ? '' : `ROPA-${String(index + 1).padStart(3, '0')}`;
}

// --- Clause ↔ Control (the app's own clause library) -----------------------

export function buildClausesPage() {
  const chapters = [];
  for (const chapter of CLAUSES.chapters) {
    const mappedRows = countBy(chapter.rows, (row) => row.controls.length > 0);
    chapters.push({
      key: chapter.key,
      title: chapter.title,
      mapped: `${mappedRows}/${chapter.rows.length}`,
      pct: chapter.rows.length ? Math.round((100 * mappedRows) / chapter.rows.length) : 0,
      rows: chapter.rows.map((row) => ({ ...row, penalty: row.penalty || null, controls: [...row.controls] }))
    });
  }
  return {
    clauses: { crumb: CLAUSES.crumb, chapters },
    controls: CONTROLS,
    dsar_overview: []
  };
}

// --- Notice design --------------------------------------------------------------

// The four elements a missing notice lacks (the app's own wording).
const MISSING_NOTICE_LACKS = [
  { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
  { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
  { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
  { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
];

/** The lineage graph's view: purposes whose activity has no notice yet. */
export function buildNoticesPage(applicationId) {
  const appName = applicationNameOf(applicationId);
  const needsDesign = [];
  for (const purpose of purposesWithoutNotice(applicationId)) {
    const activity = activitiesOf(applicationId).find((candidate) => candidate.purpose_key === purpose.key);
    const recipients = [];
    for (const vendor of vendorsOf(applicationId)) {
      if (activity && activity.vendors.includes(vendor.code)) recipients.push(vendor.name);
    }
    needsDesign.push({
      key: purpose.key,
      consent_key: purpose.key,
      ropa: activity ? ropaIdOf(applicationId, activity.activity_id) : '',
      app: appName,
      pii_line: `${purpose.pii_types.length} PII types`,
      status: 'no notice',
      ref: 'S.5(1)',
      about: `${activity ? activity.description : purpose.ropa_activity} This activity collects personal data but is not linked to any privacy notice. Under S.5(1) every consent request must be preceded or accompanied by a notice.`,
      pii: [...purpose.pii_types],
      items: purpose.pii_types.map((item) => ({ pii: item, purpose: purpose.ropa_activity })),
      retention: purpose.retention_text,
      covers: {
        pii: [...purpose.pii_types],
        purpose: purpose.ropa_activity,
        datastores: activity ? activity.stores.join('; ') : '—',
        recipients: recipients.length ? recipients.join('; ') : 'None identified'
      },
      lacks: MISSING_NOTICE_LACKS,
      draft: null
    });
  }
  const run = CURRENT_RUN[applicationId];
  return {
    crumb: PAGE_TEXT.noticesCrumb,
    intro: PAGE_TEXT.noticesIntro,
    as_of: `${dayString(-run.days_ago)}T09:00:00`,
    needs_design: needsDesign,
    needs_rework: []
  };
}

// --- Consent manager ------------------------------------------------------------

export function buildConsentPage() {
  return {
    crumb: PAGE_TEXT.consentCrumb,
    intro: PAGE_TEXT.consentIntro,
    brand_accents: BRAND_ACCENTS,
    widget_types: ['banner', 'prefcenter'],
    preview: { footer_rights: '', agree: '', not_now: '', note: '' },
    screens: []
  };
}

export { activityName };

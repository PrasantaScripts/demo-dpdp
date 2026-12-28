// The in-memory database of the demo. It is built from the files in ./data
// when the page loads; every action in the demo (a status change, a new
// request, a published notice …) changes these records, so the change shows
// on every screen. Reloading the page starts again from ./data.
//
// Records are kept in the shapes the real API returns, so the handlers can
// hand them out almost unchanged.
import { normalizeDesign } from '@/lib/screenDesign.js';
import { NOTICE_LINT_VERSION } from '@/lib/noticeLint.js';
import { SCREEN_LINT_VERSION } from '@/lib/screenLint.js';
import { daysAgo, daysFromNow } from './dates.js';
import { ORGANIZATION, APPLICATIONS, USERS, userName } from './data/company.js';
import { PURPOSES } from './data/purposes.js';
import { NOTICES } from './data/notices.js';
import { CONSENT_SCREENS } from './data/consentScreens.js';
import { POLICIES } from './data/policies.js';
import { PRINCIPALS } from './data/consentRecords.js';
import { REQUESTS, ANSWER_WINDOW_DAYS } from './data/requests.js';
import { VENDORS } from './data/vendors.js';
import { ACTIVITIES } from './data/ropa.js';
import { FINDINGS } from './data/findings.js';
import {
  CUSTOM_ROLES, API_KEYS, WEBHOOK_ENDPOINTS, WEBHOOK_DELIVERIES, AUDIT_ENTRIES,
  RETENTION_VIOLATIONS, AI_GENERATIONS, TRANSLATION_USES, AI_RATES
} from './data/settings.js';
import { POLICY_TITLES } from '@/lib/policies.js';
import { fillBlanks, policyTitle, writePolicyBody } from './policyWriter.js';
import { legitimateUsesIn, policyFacts } from './policyFacts.js';

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function isoOrNull(daysAgoValue) {
  return daysAgoValue === null || daysAgoValue === undefined ? null : daysAgo(daysAgoValue);
}

// --- Notices ---------------------------------------------------------------

function noticeApproval(approval) {
  return {
    status: approval.status,
    requested_by: approval.requested_by,
    requested_at: isoOrNull(approval.requested_days_ago),
    requested_by_name: approval.requested_by ? userName(approval.requested_by) : null,
    approved_by: approval.approved_by,
    approved_at: isoOrNull(approval.approved_days_ago),
    approved_by_name: approval.approved_by ? userName(approval.approved_by) : null,
    self_approved: approval.self_approved
  };
}

function translationRecords(translations) {
  const records = {};
  for (const [language, entry] of Object.entries(translations)) {
    const at = daysAgo(entry.translated_days_ago);
    records[language] = {
      status: entry.status, translated_at: at, translated_by: entry.translated_by,
      edited_by_human: entry.edited_by_human, approved_at: at, approved_by: entry.approved_by
    };
  }
  return records;
}

function noticeRecord(spec) {
  const approval = noticeApproval(spec.approval);
  const versions = [];
  if (spec.version > 0) {
    const publishedAt = daysAgo(spec.published_days_ago);
    versions.push({
      version: spec.version,
      snapshot: { title: spec.title, body_by_language: copy(spec.body_by_language), purpose_key: spec.purpose_key },
      published_at: publishedAt,
      published_by: spec.approval.approved_by,
      approval: copy(approval),
      lint: { version: NOTICE_LINT_VERSION, checked_at: publishedAt, results: [] }
    });
  }
  let generated = null;
  if (spec.generated) {
    generated = {
      by: spec.generated.by,
      model: spec.generated.model,
      translated_by: spec.generated.translated_by,
      generated_at: daysAgo(spec.generated.generated_days_ago),
      original: { ...copy(spec.generated.original), translations: {} }
    };
  }
  return {
    id: spec.id,
    application_id: spec.application_id,
    code: spec.code,
    purpose_key: spec.purpose_key,
    title: spec.title,
    body_by_language: copy(spec.body_by_language),
    audio_keys: {},
    status: spec.status,
    version: spec.version,
    versions,
    legacy_notified: spec.legacy_notified,
    translation_languages: [...spec.translation_languages],
    translations: translationRecords(spec.translations),
    approval,
    has_unpublished_changes: spec.has_unpublished_changes,
    listen_languages: [...spec.listen_languages],
    analysis_ref: null,
    covers_consent_refs: [],
    generated,
    source_change: null
  };
}

// --- Consent screens -------------------------------------------------------

function screenApproval(approval) {
  return {
    status: approval.status,
    requested_by: approval.requested_by,
    requested_at: isoOrNull(approval.requested_days_ago),
    requested_by_name: approval.requested_by ? userName(approval.requested_by) : null,
    approved_by: approval.approved_by,
    approved_at: isoOrNull(approval.approved_days_ago),
    approved_by_name: approval.approved_by ? userName(approval.approved_by) : null,
    self_approved: approval.self_approved
  };
}

// A purpose asks for consent unless its data says otherwise.
function purposeRecord(spec) {
  return { lawful_basis: 'consent', legitimate_use_clause: null, legitimate_use_note: '', ...copy(spec) };
}

/** A screen's two records: the consent banner and its preference centre, joined as a group. */
function screenPair(spec, notices, purposes) {
  const group = `group-${spec.id}`;
  return [
    { ...screenRecord({ ...spec, widget_type: 'banner' }, notices, purposes), group_id: group },
    { ...screenRecord({ ...spec, id: `${spec.id}-prefcentre`, display_id: spec.prefcentre_id, widget_type: 'prefcenter' }, notices, purposes), group_id: group }
  ];
}

function screenRecord(spec, notices, purposes) {
  const purposeBlocks = {};
  for (const language of spec.languages) purposeBlocks[language] = [];

  for (const block of spec.blocks) {
    const purpose = purposes.find((candidate) => candidate.application_id === spec.application_id && candidate.key === block.purpose_key);
    const notice = block.notice_code ? notices.find((candidate) => candidate.code === block.notice_code) : null;
    const items = purpose ? [...purpose.pii_types] : [];
    for (const language of spec.languages) {
      const words = block[language];
      const translatedBlock = {
        purpose_key: block.purpose_key,
        title: words.title,
        activity: words.activity,
        items: [...items],
        retention_text: words.retention_text,
        notice_id: notice ? notice.id : null,
        notice_version: notice ? notice.version : null
      };
      if (language === 'en') translatedBlock.default_on = false;
      purposeBlocks[language].push(translatedBlock);
    }
  }

  const languages = {};
  const name = [];
  const translations = {};
  for (const language of spec.languages) {
    languages[language] = true;
    name.push({ [language]: spec.name[language] });
    if (language !== 'en') {
      const at = daysAgo(spec.updated);
      translations[language] = {
        status: 'approved', translated_at: at, translated_by: 'sarvam',
        edited_by_human: false, approved_at: at, approved_by: 'machine'
      };
    }
  }

  const design = normalizeDesign(null);
  const branding = { accent_hex: spec.accent_hex, logo_url: null, launcher: { show: spec.launcher !== false, position: 'bottom-right' } };
  const versions = [];
  if (spec.version > 0) {
    const publishedAt = daysAgo(spec.published);
    versions.push({
      version: spec.version,
      published_at: publishedAt,
      published_by: spec.approval.approved_by,
      snapshot: {
        display_id: spec.display_id, name: copy(name), widget_type: spec.widget_type, branding: copy(branding),
        design: copy(design), languages: copy(languages), purpose_blocks: copy(purposeBlocks), version: spec.version
      },
      lint: { version: SCREEN_LINT_VERSION, checked_at: publishedAt, results: [] }
    });
  }

  return {
    id: spec.id,
    tenant_id: ORGANIZATION.id,
    application_id: spec.application_id,
    display_id: spec.display_id,
    created_by: spec.approval.requested_by || 'user-rohan',
    name,
    widget_type: spec.widget_type,
    group_id: null,
    branding,
    template_key: 'default',
    design,
    languages,
    purpose_blocks: purposeBlocks,
    translations,
    status: spec.status,
    approval: screenApproval(spec.approval),
    version: spec.version,
    versions,
    has_unpublished_changes: false,
    updated_on: daysAgo(spec.updated)
  };
}

// --- Policy documents --------------------------------------------------------

function policyRecord(applicationId, kind, database) {
  const spec = POLICIES.find((candidate) => candidate.application_id === applicationId && candidate.kind === kind) || {};
  const document = {
    kind, application_id: applicationId, enabled: Boolean(spec.enabled), source: 'text', url: null,
    title_by_language: { en: POLICY_TITLES[kind] }, body_by_language: { en: '' }, languages: ['en'],
    cookie_rows: copy(spec.cookie_rows || []), generated: null,
    version: spec.version || 0, has_unpublished_changes: false, published: null,
    updated_on: daysAgo(spec.published ?? 3)
  };
  if (spec.enabled && kind !== 'legitimate_uses') {
    const facts = policyFacts(document, database);
    document.languages = [...spec.languages];
    for (const language of spec.languages) {
      document.title_by_language[language] = policyTitle(kind, language);
      document.body_by_language[language] = fillBlanks(writePolicyBody(kind, facts, language), spec.blanks);
    }
    document.generated = { by: 'ai', model: AI_RATES.model, generated_at: document.updated_on, original: writePolicyBody(kind, facts, 'en') };
  }
  if (document.version > 0) {
    document.published = {
      version: document.version, published_at: document.updated_on, published_by_name: userName(spec.published_by),
      enabled: document.enabled, source: 'text', url: null,
      title_by_language: copy(document.title_by_language), body_by_language: copy(document.body_by_language),
      uses: kind === 'legitimate_uses' ? legitimateUsesIn(database.purposes, applicationId) : []
    };
  }
  return document;
}

// --- Consent vault ---------------------------------------------------------

function principalRecord(spec) {
  const events = [];
  for (const row of spec.events) {
    const [purposeKey, decision, days, screenId, screenVersion, channel, language] = row;
    events.push({
      purpose_key: purposeKey, decision, occurred_at: daysAgo(days, 11, 30),
      screen_id: screenId, screen_version: screenVersion, channel, language
    });
  }
  // Oldest first, so the last event for a purpose is the current state.
  events.sort((first, second) => first.occurred_at.localeCompare(second.occurred_at));
  return { ...copy(spec), events };
}

// --- DSAR requests ---------------------------------------------------------

function requestRecord(spec) {
  return {
    record_id: spec.record_id,
    code: spec.code,
    application_id: spec.application_id,
    principal_name: spec.principal_name,
    principal_email: spec.principal_email,
    type: spec.type,
    language: spec.language,
    source: spec.source,
    channel_label: spec.channel_label,
    audio_key: spec.audio ? 'demo-placeholder-audio' : null,
    transcription: spec.transcription,
    message: spec.message || null,
    message_en: spec.message_en || null,
    note: spec.note,
    purposes: [...spec.purposes],
    received_on: daysAgo(spec.received, 9, 30),
    due_on: daysFromNow(ANSWER_WINDOW_DAYS - spec.received, 9, 30),
    status: spec.status,
    step: spec.step,
    response_draft: spec.draft,
    responded_at: isoOrNull(spec.responded_days_ago),
    updated_at: isoOrNull(spec.responded_days_ago) || daysAgo(1)
  };
}

// --- Vendors ---------------------------------------------------------------

function vendorRecord(spec) {
  return {
    ...copy(spec),
    signed_on: spec.signed_on === null ? null : daysFromNow(spec.signed_on),
    expires_on: spec.expires_on === null ? null : daysFromNow(spec.expires_on),
    activities: spec.activities ? [...spec.activities] : []
  };
}

// --- Findings --------------------------------------------------------------

function findingRecord(spec) {
  const triage = spec.triage;
  return {
    ...copy(spec),
    detected_on: daysAgo(spec.detected),
    triage: {
      status: triage.status,
      note: triage.note,
      updated_at: isoOrNull(triage.updated_days_ago),
      updated_by: triage.by,
      updated_by_name: triage.by ? userName(triage.by) : null
    }
  };
}

// --- Settings --------------------------------------------------------------

function apiKeyRecord(spec) {
  return {
    id: spec.id, application_id: spec.application_id, name: spec.name, type: spec.type,
    key_prefix: spec.key_prefix, status: spec.status,
    expires_at: daysFromNow(spec.expires), retention_until: daysFromNow(spec.retention),
    last_used_at: spec.last_used === null ? null : daysFromNow(spec.last_used, 8, 15)
  };
}

function auditRecord(spec) {
  const hoursAgo = Math.round(spec.days * 24);
  const timestamp = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
  return {
    _id: spec.id,
    tenant_id: ORGANIZATION.id,
    actor: { user_id: spec.actor, api_key_id: null, system: spec.actor === null },
    action: spec.action,
    target: { collection: spec.collection, id: spec.id, code: spec.code },
    before: spec.before,
    after: spec.after,
    timestamp,
    created_at: timestamp
  };
}

function retentionRecord(spec) {
  return {
    _id: spec.id,
    tenant_id: ORGANIZATION.id,
    application_id: spec.application_id,
    source_collection: spec.source_collection,
    source_id: spec.source_id,
    code: spec.code,
    retention_until: daysFromNow(spec.retention_until, 0, 0),
    detected_at: daysAgo(spec.detected, 2, 0),
    status: spec.status,
    resolved_at: spec.resolved === undefined ? null : daysAgo(spec.resolved),
    resolved_by: spec.resolved_by || null,
    resolve_comment: spec.comment || null
  };
}

function deliveryRecord(spec) {
  const createdAt = daysAgo(spec.created, 14, 5);
  return {
    id: spec.id, endpoint_id: spec.endpoint_id, event: spec.event, attempt: spec.attempt,
    status: spec.status, response_code: spec.response_code, next_retry_at: null,
    delivered_at: spec.status === 'delivered' ? createdAt : null, created_at: createdAt
  };
}

// ---------------------------------------------------------------------------

export function createDatabase() {
  const purposes = PURPOSES.map(purposeRecord);
  const notices = NOTICES.map(noticeRecord);
  const database = {
    organization: copy(ORGANIZATION),
    applications: copy(APPLICATIONS),
    users: copy(USERS),
    customRoles: copy(CUSTOM_ROLES),
    purposes,
    notices,
    screens: CONSENT_SCREENS.flatMap((spec) => screenPair(spec, notices, purposes)),
    principals: PRINCIPALS.map(principalRecord),
    requests: REQUESTS.map(requestRecord),
    vendors: VENDORS.map(vendorRecord),
    activities: copy(ACTIVITIES),
    findings: FINDINGS.map(findingRecord),
    attachments: [],
    apiKeys: API_KEYS.map(apiKeyRecord),
    webhookEndpoints: copy(WEBHOOK_ENDPOINTS),
    webhookDeliveries: WEBHOOK_DELIVERIES.map(deliveryRecord),
    auditEntries: AUDIT_ENTRIES.map(auditRecord),
    retentionViolations: RETENTION_VIOLATIONS.map(retentionRecord),
    aiGenerations: copy(AI_GENERATIONS),
    translationUses: copy(TRANSLATION_USES),
    // Numbers for the next record of each kind created during the demo.
    nextNumber: { dsar: 142, vendor: 11, notice: 10, screen: 11, record: 1 }
  };
  database.policies = [];
  for (const application of database.applications) {
    for (const kind of Object.keys(POLICY_TITLES)) database.policies.push(policyRecord(application.id, kind, database));
  }
  return database;
}

// The one database the mocked API works on.
export let db = createDatabase();

/** Starts again from ./data (used by tests). */
export function resetDatabase() {
  db = createDatabase();
  return db;
}

/** A new id for a record created during the demo. */
export function newId(prefix) {
  const number = db.nextNumber.record;
  db.nextNumber.record += 1;
  return `${prefix}-new-${number}`;
}

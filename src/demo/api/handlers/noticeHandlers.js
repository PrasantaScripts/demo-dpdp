// Notices: write → translate → approve → publish, the AI writer, restoring
// an AI-written original, and "Listen". Notices are checked with the app's
// own notice checks before approval and publishing, as the server does.
import { NOTICE_LINT_VERSION } from '@/lib/noticeLint.js';
import { normalizePurposeKey } from '@/lib/purposeKey.js';
import { route, ok, created, fail, notFound, file } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { AI_RATES } from '../../data/settings.js';
import { applicationIdOf, noticeBlockers, noticeCheckResults } from '../../pages/shared.js';
import { writeNoticeBody, translateNoticeBody, NO_SAMPLE_TRANSLATION } from '../../writer.js';
import { placeholderChime } from '../../audio.js';
import { recordAudit } from '../auditLog.js';

function noticeById(id) {
  return db.notices.find((notice) => notice.id === id) || null;
}

/** The notice as the list endpoint returns it: the last version only. */
function listedNotice(notice) {
  return { ...notice, versions: notice.versions.slice(-1) };
}

function noApproval() {
  return {
    status: 'none', requested_by: null, requested_at: null, requested_by_name: null,
    approved_by: null, approved_at: null, approved_by_name: null, self_approved: false
  };
}

function blockerRefusal(notice) {
  const blockers = noticeBlockers(notice);
  if (blockers.length === 0) return null;
  const details = blockers.map((blocker) => `${blocker.id} ${blocker.label} — ${blocker.why}`);
  return fail(409, 'STATE_TRANSITION_INVALID', `${notice.code} does not pass the required checks`, details);
}

function hasGrievanceContact() {
  const contact = db.organization.grievance_contact || {};
  return Boolean(String(contact.email || '').trim() || String(contact.phone || '').trim());
}

function nextNoticeCode() {
  const number = db.nextNumber.notice;
  db.nextNumber.notice += 1;
  return `NTC-${String(number).padStart(3, '0')}`;
}

function newNotice({ applicationId, purposeKey, title, bodies, languages, generated }) {
  return {
    id: newId('notice'),
    application_id: applicationId,
    code: nextNoticeCode(),
    purpose_key: purposeKey,
    title,
    body_by_language: bodies,
    audio_keys: {},
    status: 'draft',
    version: 0,
    versions: [],
    legacy_notified: false,
    translation_languages: languages,
    translations: {},
    approval: noApproval(),
    has_unpublished_changes: true,
    listen_languages: ['en', 'hi', 'bn'].filter((code) => languages.includes(code)),
    analysis_ref: null,
    covers_consent_refs: [],
    generated,
    source_change: null
  };
}

function purposeExistsWithNotice(applicationId, purposeKey) {
  const wanted = normalizePurposeKey(purposeKey);
  return db.notices.some((notice) => notice.application_id === applicationId && normalizePurposeKey(notice.purpose_key) === wanted);
}

// --- Reads ----------------------------------------------------------------------

route('GET', '/notices', ({ query }) => {
  const applicationId = applicationIdOf(query);
  const notices = db.notices.filter((notice) => notice.application_id === applicationId);
  let published = 0;
  let compliant = 0;
  for (const notice of notices) {
    if (notice.version > 0) published += 1;
    if (notice.version > 0 && noticeBlockers(notice).length === 0) compliant += 1;
  }
  return ok(notices.map(listedNotice), {
    meta: { page: 1, limit: notices.length, total: notices.length },
    counts: { missing: 0, published, compliant }
  });
});

route('GET', '/notices/:id', ({ params }) => {
  const notice = noticeById(params.id);
  return notice ? ok({ ...notice }) : notFound('Notice');
});

// The notice read aloud: a short generated chime stands in for the audio.
route('GET', '/notices/:id/audio/:language', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  return file(placeholderChime(), `${notice.code}-${params.language}.wav`);
});

// --- Write and edit ----------------------------------------------------------------

route('POST', '/notices', ({ body }) => {
  const applicationId = body.application_id || db.applications[0].id;
  if (!hasGrievanceContact()) return fail(400, 'VALIDATION_ERROR', 'Add the DPO / Grievance Officer first');
  if (purposeExistsWithNotice(applicationId, body.purpose_key)) {
    return fail(409, 'CONFLICT', 'This purpose already has a notice');
  }
  const languages = ['en', ...(body.translation_languages || []).filter((code) => code !== 'en')];
  const notice = newNotice({
    applicationId,
    purposeKey: body.purpose_key,
    title: String(body.title || '').trim() || 'Privacy notice',
    bodies: { en: body.body_by_language?.en || '' },
    languages,
    generated: null
  });
  db.notices.push(notice);
  return created({ ...notice });
});

route('PATCH', '/notices/:id', ({ params, body }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  const before = JSON.stringify({ title: notice.title, bodies: notice.body_by_language });
  const englishBefore = notice.body_by_language.en;

  if (typeof body.title === 'string') notice.title = body.title;
  if (body.body_by_language) notice.body_by_language = { ...notice.body_by_language, ...body.body_by_language };
  if (Array.isArray(body.translation_languages)) {
    notice.translation_languages = ['en', ...body.translation_languages.filter((code) => code !== 'en')];
  }

  const after = JSON.stringify({ title: notice.title, bodies: notice.body_by_language });
  if (before !== after) {
    notice.approval = noApproval();
    notice.has_unpublished_changes = true;
    notice.source_change = null;
  }
  // When the English changes, the other languages are out of date.
  if (notice.body_by_language.en !== englishBefore) {
    for (const language of Object.keys(notice.body_by_language)) {
      if (language === 'en') continue;
      notice.translations[language] = { ...(notice.translations[language] || {}), status: 'stale', approved_at: null, approved_by: null };
    }
  }
  return ok({ ...notice });
});

// --- Translate ----------------------------------------------------------------------

function languageIsDone(notice, language) {
  const hasText = String(notice.body_by_language[language] || '').trim() !== '';
  return hasText && notice.translations[language]?.status !== 'stale';
}

route('POST', '/notices/:id/translate', ({ params, body }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  const english = String(notice.body_by_language.en || '');
  if (!english.trim()) return fail(400, 'VALIDATION_ERROR', 'Write the English notice first');

  let languages = Array.isArray(body.languages) && body.languages.length
    ? body.languages
    : notice.translation_languages.filter((code) => code !== 'en' && !languageIsDone(notice, code));
  languages = languages.filter((code) => code !== 'en');
  if (languages.length === 0) return fail(400, 'VALIDATION_ERROR', 'Every language is already translated');

  const translated = [];
  const failures = [];
  for (const language of languages) {
    const text = translateNoticeBody(english, language);
    if (!text) {
      failures.push({ language, message: NO_SAMPLE_TRANSLATION });
      continue;
    }
    const now = new Date().toISOString();
    notice.body_by_language[language] = text;
    notice.translations[language] = {
      status: 'approved', translated_at: now, translated_by: 'sarvam', edited_by_human: false, approved_at: now, approved_by: 'machine'
    };
    if (!notice.translation_languages.includes(language)) notice.translation_languages.push(language);
    if (!notice.listen_languages.includes(language)) notice.listen_languages.push(language);
    translated.push(language);
  }
  if (translated.length) {
    notice.approval = noApproval();
    notice.has_unpublished_changes = true;
    recordAudit('notice.translated', 'notices', notice.code, null, { languages: translated });
  }
  return ok({ ...notice, translated, failures });
});

// --- Approval and publishing -----------------------------------------------------------

function nothingToPublish(notice) {
  return notice.has_unpublished_changes === false;
}

route('POST', '/notices/:id/request-approval', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  if (notice.approval.status === 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Approval has already been requested');
  if (nothingToPublish(notice)) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  const refusal = blockerRefusal(notice);
  if (refusal) return refusal;
  notice.approval = {
    ...noApproval(), status: 'pending', requested_by: DEMO_USER.id, requested_at: new Date().toISOString(), requested_by_name: DEMO_USER.name
  };
  recordAudit('notice.approval_requested', 'notices', notice.code, null, null);
  return ok({ ...notice });
});

route('POST', '/notices/:id/approve', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  if (notice.approval.status !== 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing is waiting for approval');
  if (notice.approval.requested_by === DEMO_USER.id) return fail(403, 'FORBIDDEN', 'Someone else must approve your own request');
  notice.approval = {
    ...notice.approval, status: 'approved', approved_by: DEMO_USER.id, approved_at: new Date().toISOString(), approved_by_name: DEMO_USER.name
  };
  recordAudit('notice.approved', 'notices', notice.code, null, null);
  return ok({ ...notice });
});

function publish(notice) {
  const now = new Date().toISOString();
  notice.version += 1;
  notice.status = 'published';
  notice.has_unpublished_changes = false;
  notice.source_change = null;
  notice.versions.push({
    version: notice.version,
    snapshot: { title: notice.title, body_by_language: { ...notice.body_by_language }, purpose_key: notice.purpose_key },
    published_at: now,
    published_by: DEMO_USER.id,
    approval: { ...notice.approval },
    lint: { version: NOTICE_LINT_VERSION, checked_at: now, results: noticeCheckResults(notice).map(({ id, level, pass }) => ({ id, level, pass })) }
  });
  recordAudit('notice.published', 'notices', notice.code, { version: notice.version - 1 }, { version: notice.version });
}

route('POST', '/notices/:id/publish', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  if (nothingToPublish(notice)) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  if (notice.approval.status !== 'approved') return fail(403, 'FORBIDDEN', 'The notice must be approved before it is published');
  const refusal = blockerRefusal(notice);
  if (refusal) return refusal;
  publish(notice);
  return ok({ ...notice });
});

route('POST', '/notices/:id/approve-and-publish', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  if (nothingToPublish(notice)) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  if (notice.approval.status === 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Approval has been requested: approve it instead');
  const refusal = blockerRefusal(notice);
  if (refusal) return refusal;
  const now = new Date().toISOString();
  notice.approval = {
    status: 'approved', requested_by: DEMO_USER.id, requested_at: now, requested_by_name: DEMO_USER.name,
    approved_by: DEMO_USER.id, approved_at: now, approved_by_name: DEMO_USER.name, self_approved: true
  };
  publish(notice);
  return ok({ ...notice });
});

// --- The AI writer ------------------------------------------------------------------------

route('POST', '/notices/:id/restore-original', ({ params }) => {
  const notice = noticeById(params.id);
  if (!notice) return notFound('Notice');
  const original = notice.generated?.original;
  if (!original) return fail(409, 'CONFLICT', 'This notice was not written by the AI writer');
  const before = JSON.stringify({ title: notice.title, bodies: notice.body_by_language });
  notice.title = original.title;
  notice.body_by_language = { ...original.body_by_language };
  const now = new Date().toISOString();
  notice.translations = {};
  for (const language of Object.keys(notice.body_by_language)) {
    if (language === 'en') continue;
    notice.translations[language] = { status: 'approved', translated_at: now, translated_by: 'sarvam', edited_by_human: false, approved_at: now, approved_by: 'machine' };
  }
  if (JSON.stringify({ title: notice.title, bodies: notice.body_by_language }) !== before) {
    notice.approval = noApproval();
    notice.has_unpublished_changes = true;
  }
  recordAudit('notice.original_restored', 'notices', notice.code, null, null);
  return ok({ ...notice });
});

/** The purpose a request is about: a stored one, else the one sent along. */
function purposeFor(applicationId, purposeKey, sentPurpose) {
  const stored = db.purposes.find((purpose) => purpose.application_id === applicationId
    && normalizePurposeKey(purpose.key) === normalizePurposeKey(purposeKey));
  if (stored) return stored;
  if (!sentPurpose) return null;
  return {
    key: purposeKey, title: sentPurpose.title || purposeKey, pii_types: sentPurpose.pii_types || [],
    retention_text: sentPurpose.retention_text || '', ropa_activity: sentPurpose.activity || null
  };
}

function recordGeneration(applicationId, purposeKey, body) {
  const inputTokens = 4800 + body.length;
  const outputTokens = Math.round(body.length / 3);
  db.aiGenerations.push({
    id: newId('gen'), days: 0, user: DEMO_USER.id, application_id: applicationId, purpose_key: purposeKey,
    attempts: 1, outcome: 'ok', input_tokens: inputTokens, output_tokens: outputTokens
  });
  const usd = (inputTokens * AI_RATES.input_per_m_usd + outputTokens * AI_RATES.output_per_m_usd) / 1000000;
  return { usd, inr: usd * AI_RATES.usd_to_inr };
}

function failingChecks(notice) {
  return noticeBlockers(notice).map((blocker) => ({ id: blocker.id, label: blocker.label, why: blocker.why }));
}

// "Generate with AI" in the New notice dialog: the text only, nothing saved.
route('POST', '/ai/notice-body', ({ body }) => {
  const applicationId = body.application_id || db.applications[0].id;
  const purpose = purposeFor(applicationId, body.purpose_key, body.purpose);
  if (!purpose) return fail(400, 'VALIDATION_ERROR', 'Pick a purpose first');
  const text = writeNoticeBody(purpose, db.organization);
  const cost = recordGeneration(applicationId, purpose.key, text);
  const draft = { application_id: applicationId, purpose_key: purpose.key, title: `${purpose.title} notice`, body_by_language: { en: text }, translation_languages: ['en'] };
  return ok({ body: text, failing_checks: failingChecks(draft), attempts: 1, model: AI_RATES.model, cost });
});

// "Generate notices": write, translate and save a draft for one purpose.
route('POST', '/notices/generate', ({ body }) => {
  const applicationId = body.application_id || db.applications[0].id;
  if (!hasGrievanceContact()) return fail(400, 'VALIDATION_ERROR', 'Add the DPO / Grievance Officer first');
  if (purposeExistsWithNotice(applicationId, body.purpose_key)) return fail(409, 'CONFLICT', 'This purpose already has a notice');

  let purpose = purposeFor(applicationId, body.purpose_key, body.purpose);
  if (!purpose) return fail(400, 'VALIDATION_ERROR', 'Unknown purpose');
  if (!purpose.id) {
    // A purpose only the analysis knew about is saved, as the real writer does.
    purpose = { ...purpose, id: newId('purpose'), application_id: applicationId, status: 'active', recipients: [], source: null };
    db.purposes.push(purpose);
  }

  const english = writeNoticeBody(purpose, db.organization);
  const bodies = { en: english };
  const translations = {};
  const translationFailures = [];
  const requested = (body.languages || []).filter((code) => code !== 'en');
  for (const language of requested) {
    const text = translateNoticeBody(english, language);
    if (!text) {
      translationFailures.push({ language, message: NO_SAMPLE_TRANSLATION });
      continue;
    }
    const now = new Date().toISOString();
    bodies[language] = text;
    translations[language] = { status: 'approved', translated_at: now, translated_by: 'sarvam', edited_by_human: false, approved_at: now, approved_by: 'machine' };
  }

  const title = `${purpose.title} notice`;
  const notice = newNotice({
    applicationId,
    purposeKey: purpose.key,
    title,
    bodies,
    languages: ['en', ...Object.keys(bodies).filter((code) => code !== 'en')],
    generated: {
      by: 'ai', model: AI_RATES.model, translated_by: 'sarvam', generated_at: new Date().toISOString(),
      original: { title, body_by_language: { ...bodies }, translations: {} }
    }
  });
  notice.translations = translations;
  db.notices.push(notice);
  const cost = recordGeneration(applicationId, purpose.key, english);
  recordAudit('notice.generated', 'notices', notice.code, null, { purpose_key: purpose.key });
  return created({ notice: { ...notice }, failing_checks: failingChecks(notice), translation_failures: translationFailures, cost });
});

// Purposes, consent screens (design → translate → approve → publish) and the
// consent vault. Screens are checked with the app's own screen checks before
// approval and publishing, as the server does.
import { lintScreen, blockingProblems, SCREEN_LINT_VERSION } from '@/lib/screenLint.js';
import { normalizeDesign } from '@/lib/screenDesign.js';
import { route, ok, created, fail, notFound } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { applicationIdOf } from '../../pages/shared.js';
import {
  consentSummary, searchPrincipals, principalHistory, principalReceipt, purposePrincipals, piiPrincipals
} from '../../pages/reports.js';
import { translatePhrase, NO_SAMPLE_TRANSLATION } from '../../writer.js';
import { recordAudit } from '../auditLog.js';

const WIDGET_TYPES = ['banner', 'prefcenter'];

// --- Purposes -----------------------------------------------------------------

/** The lawful basis an edit leaves a purpose with; a legitimate use needs its Section 7 clause. */
function lawfulBasisOf(body, current = {}) {
  const basis = body.lawful_basis ?? current.lawful_basis ?? 'consent';
  if (basis === 'consent') return { basis: { lawful_basis: 'consent', legitimate_use_clause: null, legitimate_use_note: '' } };
  const clause = body.legitimate_use_clause ?? current.legitimate_use_clause;
  if (!clause) return { refusal: fail(400, 'VALIDATION_ERROR', 'A legitimate use needs its Section 7 clause') };
  const note = body.legitimate_use_note ?? current.legitimate_use_note ?? '';
  return { basis: { lawful_basis: basis, legitimate_use_clause: clause, legitimate_use_note: note } };
}

route('GET', '/purposes', ({ query }) => {
  const applicationId = applicationIdOf(query);
  return ok(db.purposes.filter((purpose) => purpose.application_id === applicationId).map((purpose) => ({ ...purpose })));
});

route('POST', '/purposes', ({ body }) => {
  const applicationId = body.application_id || db.applications[0].id;
  const key = String(body.key || '').trim();
  if (!/^[a-z0-9_]{2,40}$/.test(key)) {
    return fail(400, 'VALIDATION_ERROR', 'Check the purpose', [{ field: 'key', message: 'Use 2–40 lower-case letters, digits or _' }]);
  }
  if (db.purposes.some((purpose) => purpose.application_id === applicationId && purpose.key === key)) {
    return fail(409, 'CONFLICT', `A purpose with the key "${key}" already exists`);
  }
  const { basis, refusal } = lawfulBasisOf(body);
  if (refusal) return refusal;
  const purpose = {
    id: newId('purpose'),
    application_id: applicationId,
    key,
    title: String(body.title || key).trim(),
    pii_types: [...(body.pii_types || [])],
    retention_text: body.retention_text || '',
    ropa_activity: body.ropa_activity || null,
    status: 'active',
    recipients: [],
    source: null,
    ...basis
  };
  db.purposes.push(purpose);
  return created({ ...purpose });
});

route('PATCH', '/purposes/:id', ({ params, body }) => {
  const purpose = db.purposes.find((candidate) => candidate.id === params.id);
  if (!purpose) return notFound('Purpose');
  const { basis, refusal } = lawfulBasisOf(body, purpose);
  if (refusal) return refusal;
  if (basis.lawful_basis === 'legitimate_use' && purpose.lawful_basis !== 'legitimate_use') {
    const asking = db.screens.filter((screen) => screen.application_id === purpose.application_id && screen.status !== 'archived'
      && (screen.purpose_blocks.en || []).some((block) => block.purpose_key === purpose.key)).map((screen) => screen.display_id);
    if (asking.length) {
      return fail(409, 'CONFLICT', `It is asked for on consent screen ${asking.join(', ')}. Remove it from the screen first, then make it a legitimate use.`);
    }
  }
  Object.assign(purpose, basis);
  for (const field of ['title', 'pii_types', 'retention_text', 'ropa_activity']) {
    if (body[field] !== undefined) purpose[field] = body[field];
  }
  return ok({ ...purpose });
});

route('POST', '/purposes/:id/retire', ({ params }) => {
  const purpose = db.purposes.find((candidate) => candidate.id === params.id);
  if (!purpose) return notFound('Purpose');
  const usedLive = db.screens.some((screen) => screen.status === 'published'
    && (screen.purpose_blocks.en || []).some((block) => block.purpose_key === purpose.key));
  if (usedLive) return fail(409, 'CONFLICT', 'A published consent screen still asks for this purpose');
  purpose.status = 'retired';
  return ok({ ...purpose });
});

// --- Consent screens: helpers ----------------------------------------------------

function screenById(id) {
  return db.screens.find((screen) => screen.id === id) || null;
}

function englishName(screen) {
  const entry = (screen.name || []).find((candidate) => candidate && typeof candidate.en === 'string');
  return entry ? entry.en : '';
}

function publishedNotice(applicationId, purposeKey) {
  return db.notices.find((notice) => notice.application_id === applicationId
    && notice.purpose_key === purposeKey && notice.version > 0) || null;
}

/** The screen as the list endpoint returns it: the last version only, plus item_count. */
function listedScreen(screen) {
  const english = screen.purpose_blocks.en || [];
  let itemCount = 0;
  for (const block of english) itemCount += (block.items || []).length;
  return { ...screen, versions: screen.versions.slice(-1), item_count: itemCount };
}

function lintContext(screen) {
  const publishedNoticeIds = new Set();
  for (const notice of db.notices) {
    if (notice.application_id === screen.application_id && notice.version > 0) publishedNoticeIds.add(notice.id);
  }
  const hasPrefcenter = db.screens.some((candidate) => candidate.application_id === screen.application_id
    && candidate.widget_type === 'prefcenter'
    && (candidate.status === 'published' || (screen.group_id && candidate.group_id === screen.group_id)));
  return {
    design: normalizeDesign(screen.design),
    grievance: db.organization.grievance_contact,
    hasPrefcenter,
    publishedNoticeIds
  };
}

function lintResultsOf(screen) {
  const purposes = db.purposes.filter((purpose) => purpose.application_id === screen.application_id);
  return lintScreen(screen, purposes, lintContext(screen));
}

/** Fills in each English block's notice link from the purpose's published notice. */
function linkNotices(screen) {
  for (const block of screen.purpose_blocks.en || []) {
    const notice = publishedNotice(screen.application_id, block.purpose_key);
    block.notice_id = notice ? notice.id : null;
    block.notice_version = notice ? notice.version : null;
    if (block.default_on === undefined) block.default_on = false;
  }
}

function groupOf(screen) {
  if (!screen.group_id) return [screen];
  return db.screens.filter((candidate) => candidate.group_id === screen.group_id && candidate.status !== 'archived');
}

// What a banner and its preference centre share: an edit, translation or
// approval of one is the other's too, so the pair always goes live together.
const SHARED_FIELDS = [
  'name', 'branding', 'template_key', 'design', 'languages', 'purpose_blocks', 'translations',
  'status', 'approval', 'has_unpublished_changes', 'updated_on'
];

function syncGroup(screen) {
  for (const member of groupOf(screen)) {
    if (member === screen) continue;
    for (const field of SHARED_FIELDS) member[field] = JSON.parse(JSON.stringify(screen[field]));
  }
}

// A change to a screen that went through approval needs a new approval.
function resetApproval(screen) {
  if (screen.approval.status === 'none') return;
  screen.approval = {
    status: 'none', requested_by: null, requested_at: null, requested_by_name: null,
    approved_by: null, approved_at: null, approved_by_name: null, self_approved: false
  };
  if (screen.status === 'pending_approval' || screen.status === 'approved') screen.status = 'draft';
}

// --- Consent screens: reads -----------------------------------------------------

route('GET', '/consent-screens', ({ query }) => {
  const applicationId = applicationIdOf(query);
  let screens = db.screens.filter((screen) => screen.application_id === applicationId);
  if (query.status) screens = screens.filter((screen) => screen.status === query.status);
  return ok(screens.map(listedScreen));
});

route('GET', '/consent-screens/:id', ({ params }) => {
  const screen = screenById(params.id);
  return screen ? ok({ ...screen }) : notFound('Consent screen');
});

route('GET', '/consent-screens/:id/lint', ({ params }) => {
  const screen = screenById(params.id);
  return screen ? ok({ results: lintResultsOf(screen) }) : notFound('Consent screen');
});

// --- Consent screens: create and edit -------------------------------------------

function newScreen(body, widgetType, groupId) {
  const number = db.nextNumber.screen;
  db.nextNumber.screen += 1;
  const now = new Date().toISOString();
  const screen = {
    id: newId('screen'),
    tenant_id: db.organization.id,
    application_id: body.application_id || db.applications[0].id,
    display_id: `SCR-${String(number).padStart(3, '0')}`,
    created_by: DEMO_USER.id,
    name: body.name || [{ en: 'New consent screen' }],
    widget_type: widgetType,
    group_id: groupId,
    branding: { accent_hex: null, logo_url: null, launcher: { show: true, position: 'bottom-right' }, ...(body.branding || {}) },
    template_key: body.template_key || 'default',
    design: normalizeDesign(body.design || null),
    languages: { en: true, ...(body.languages || {}) },
    purpose_blocks: { en: (body.purpose_blocks?.en || []).map((block) => ({ ...block })) },
    translations: {},
    status: 'draft',
    approval: {
      status: 'none', requested_by: null, requested_at: null, requested_by_name: null,
      approved_by: null, approved_at: null, approved_by_name: null, self_approved: false
    },
    version: 0,
    versions: [],
    has_unpublished_changes: false,
    updated_on: now
  };
  linkNotices(screen);
  return screen;
}

route('POST', '/consent-screens', ({ body }) => {
  const asked = Array.isArray(body.widget_types) && body.widget_types.length ? body.widget_types : [body.widget_type || 'banner'];
  const widgetTypes = WIDGET_TYPES.filter((type) => asked.includes(type));
  if (widgetTypes.length === 0) return fail(400, 'VALIDATION_ERROR', 'A consent screen is a banner or a preference centre');
  const groupId = widgetTypes.length > 1 ? newId('group') : null;
  const screens = widgetTypes.map((type) => newScreen(body, type, groupId));
  for (const screen of screens) db.screens.push(screen);
  const [first, ...others] = screens;
  const answer = { ...first };
  if (others.length) answer.group_screens = others.map((screen) => ({ ...screen }));
  return created(answer);
});

route('PATCH', '/consent-screens/:id', ({ params, body }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  const englishBefore = JSON.stringify({ name: englishName(screen), blocks: screen.purpose_blocks.en });

  if (body.name) {
    const englishEntry = body.name.find((entry) => entry && typeof entry.en === 'string');
    const others = screen.name.filter((entry) => entry && !('en' in entry));
    screen.name = [englishEntry || { en: englishName(screen) }, ...others];
  }
  if (body.branding) screen.branding = { ...screen.branding, ...body.branding };
  if (body.template_key) screen.template_key = body.template_key;
  if (body.design) screen.design = normalizeDesign(body.design);
  if (body.languages) screen.languages = { ...body.languages, en: true };
  if (body.purpose_blocks?.en) screen.purpose_blocks = { ...screen.purpose_blocks, en: body.purpose_blocks.en.map((block) => ({ ...block })) };
  linkNotices(screen);

  // When the English changes, every translation needs to be redone.
  const englishAfter = JSON.stringify({ name: englishName(screen), blocks: screen.purpose_blocks.en });
  if (englishBefore !== englishAfter) {
    for (const entry of Object.values(screen.translations)) {
      entry.status = 'stale';
      entry.approved_at = null;
      entry.approved_by = null;
    }
  }
  resetApproval(screen);
  if (screen.status === 'published') screen.has_unpublished_changes = true;
  screen.updated_on = new Date().toISOString();
  syncGroup(screen);
  return ok({ ...screen });
});

// --- Consent screens: translate ---------------------------------------------------

function translateScreenInto(screen, language) {
  const englishBlocks = screen.purpose_blocks.en || [];
  const translatedBlocks = [];
  for (const block of englishBlocks) {
    const title = translatePhrase(block.title, language);
    const activity = translatePhrase(block.activity, language);
    const retention = translatePhrase(block.retention_text, language);
    if (title === null || activity === null || retention === null) return null;
    translatedBlocks.push({
      purpose_key: block.purpose_key, title, activity, retention_text: retention,
      items: [...(block.items || [])], notice_id: block.notice_id, notice_version: block.notice_version
    });
  }
  // A screen name the demo cannot translate keeps its English name.
  const name = translatePhrase(englishName(screen), language) || englishName(screen);
  return { blocks: translatedBlocks, name };
}

route('POST', '/consent-screens/:id/translate', ({ params, body }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  const translated = [];
  const failures = [];
  for (const language of body.languages || []) {
    if (language === 'en') continue;
    if (language !== 'hi' && language !== 'bn') {
      failures.push({ language, message: NO_SAMPLE_TRANSLATION });
      continue;
    }
    const result = translateScreenInto(screen, language);
    if (!result) {
      failures.push({ language, message: NO_SAMPLE_TRANSLATION });
      continue;
    }
    screen.purpose_blocks[language] = result.blocks;
    screen.name = [...screen.name.filter((entry) => !(entry && language in entry)), { [language]: result.name }];
    const now = new Date().toISOString();
    screen.translations[language] = {
      status: 'approved', translated_at: now, translated_by: 'sarvam',
      edited_by_human: false, approved_at: now, approved_by: 'machine'
    };
    translated.push(language);
  }
  syncGroup(screen);
  if (translated.length) recordAudit('screen.translated', 'consent_screens', screen.display_id, null, { languages: translated });
  return ok({ ...screen, translated, failures });
});

route('PATCH', '/consent-screens/:id/translations/:language', ({ params, body }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  const language = params.language;
  if (body.name) screen.name = [...screen.name.filter((entry) => !(entry && language in entry)), { [language]: body.name }];
  if (Array.isArray(body.purpose_blocks)) {
    for (const edit of body.purpose_blocks) {
      const block = (screen.purpose_blocks[language] || []).find((candidate) => candidate.purpose_key === edit.purpose_key);
      if (block) Object.assign(block, edit);
    }
  }
  screen.translations[language] = { ...(screen.translations[language] || {}), status: 'draft', edited_by_human: true };
  syncGroup(screen);
  return ok({ ...screen });
});

route('POST', '/consent-screens/:id/translations/:language/approve', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  const now = new Date().toISOString();
  screen.translations[params.language] = { ...(screen.translations[params.language] || {}), status: 'approved', approved_at: now, approved_by: DEMO_USER.id };
  syncGroup(screen);
  return ok({ ...screen });
});

// --- Consent screens: approval and publishing ------------------------------------

function lintRefusal(screen) {
  const blockers = blockingProblems(lintResultsOf(screen));
  if (blockers.length === 0) return null;
  return fail(409, 'STATE_TRANSITION_INVALID', `${screen.display_id} does not pass the required checks`, blockers);
}

/** Languages the screen offers that are not translated and approved yet. */
function untranslatedLanguages(screen) {
  const missing = [];
  for (const [language, offered] of Object.entries(screen.languages || {})) {
    if (!offered || language === 'en') continue;
    const ready = Array.isArray(screen.purpose_blocks[language]) && screen.translations[language]?.status === 'approved';
    if (!ready) missing.push(`${language}: waiting for translation`);
  }
  return missing;
}

function nothingChanged(screen) {
  return screen.status === 'published' && !screen.has_unpublished_changes;
}

route('POST', '/consent-screens/:id/request-approval', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  if (screen.approval.status === 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Approval has already been requested');
  if (nothingChanged(screen)) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  const refusal = lintRefusal(screen);
  if (refusal) return refusal;
  screen.approval = {
    ...screen.approval, status: 'pending', requested_by: DEMO_USER.id, requested_at: new Date().toISOString(),
    requested_by_name: DEMO_USER.name, approved_by: null, approved_at: null, approved_by_name: null, self_approved: false
  };
  if (screen.status === 'draft') screen.status = 'pending_approval';
  syncGroup(screen);
  recordAudit('screen.approval_requested', 'consent_screens', screen.display_id, null, null);
  return ok({ ...screen });
});

route('POST', '/consent-screens/:id/approve', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  if (screen.approval.status !== 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing is waiting for approval');
  if (screen.approval.requested_by === DEMO_USER.id) return fail(403, 'FORBIDDEN', 'Someone else must approve your own request');
  screen.approval = {
    ...screen.approval, status: 'approved', approved_by: DEMO_USER.id, approved_at: new Date().toISOString(),
    approved_by_name: DEMO_USER.name, self_approved: false
  };
  if (screen.status === 'pending_approval') screen.status = 'approved';
  syncGroup(screen);
  recordAudit('screen.approved', 'consent_screens', screen.display_id, null, null);
  return ok({ ...screen });
});

function publish(screen) {
  const now = new Date().toISOString();
  screen.version += 1;
  screen.status = 'published';
  screen.has_unpublished_changes = false;
  screen.updated_on = now;
  screen.versions.push({
    version: screen.version,
    published_at: now,
    published_by: DEMO_USER.id,
    snapshot: {
      display_id: screen.display_id, name: JSON.parse(JSON.stringify(screen.name)), widget_type: screen.widget_type,
      branding: { ...screen.branding }, design: screen.design, languages: { ...screen.languages },
      purpose_blocks: JSON.parse(JSON.stringify(screen.purpose_blocks)), version: screen.version
    },
    lint: { version: SCREEN_LINT_VERSION, checked_at: now, results: lintResultsOf(screen).map(({ id, level, pass }) => ({ id, level, pass })) }
  });
  recordAudit('screen.published', 'consent_screens', screen.display_id, { version: screen.version - 1 }, { version: screen.version });
}

function publishGroup(screen) {
  const group = groupOf(screen);
  for (const member of group) {
    const refusal = lintRefusal(member);
    if (refusal) return { refusal };
    const missing = untranslatedLanguages(member);
    if (missing.length) return { refusal: fail(409, 'STATE_TRANSITION_INVALID', 'Some languages are not ready', missing) };
  }
  for (const member of group) publish(member);
  const answer = { ...screen };
  const others = group.filter((member) => member.id !== screen.id);
  if (others.length) answer.group_published = others.map((member) => ({ ...member }));
  return { answer };
}

route('POST', '/consent-screens/:id/publish', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  if (nothingChanged(screen) && screen.version > 0) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  if (screen.approval.status !== 'approved') return fail(403, 'FORBIDDEN', 'The screen must be approved before it is published');
  const outcome = publishGroup(screen);
  return outcome.refusal || ok(outcome.answer);
});

route('POST', '/consent-screens/:id/approve-and-publish', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  if (nothingChanged(screen) && screen.version > 0) return fail(409, 'STATE_TRANSITION_INVALID', 'Nothing has changed since it was published');
  if (screen.approval.status === 'pending') return fail(409, 'STATE_TRANSITION_INVALID', 'Approval has been requested: approve it instead');
  const refusal = lintRefusal(screen);
  if (refusal) return refusal;
  const now = new Date().toISOString();
  for (const member of groupOf(screen)) {
    member.approval = {
      status: 'approved', requested_by: DEMO_USER.id, requested_at: now, requested_by_name: DEMO_USER.name,
      approved_by: DEMO_USER.id, approved_at: now, approved_by_name: DEMO_USER.name, self_approved: true
    };
  }
  const outcome = publishGroup(screen);
  return outcome.refusal || ok(outcome.answer);
});

route('POST', '/consent-screens/:id/archive', ({ params }) => {
  const screen = screenById(params.id);
  if (!screen) return notFound('Consent screen');
  screen.status = 'archived';
  return ok({ ...screen });
});

// --- Consent vault ----------------------------------------------------------------

route('GET', '/consent/summary', ({ query }) => ok(consentSummary(applicationIdOf(query))));

route('GET', '/consent/principals/search', ({ query }) => {
  if (String(query.q || '').trim().length < 2) return fail(400, 'VALIDATION_ERROR', 'Type at least 2 characters');
  return ok(searchPrincipals(query.application_id || '', query.q));
});

route('GET', '/consent/principals/:id/history', ({ params }) => {
  const history = principalHistory(params.id);
  return history ? ok(history) : notFound('Person');
});

route('GET', '/consent/principals/:id/receipt', ({ params }) => {
  const text = principalReceipt(params.id);
  return text ? { status: 200, body: text, headers: { 'content-type': 'text/plain' } } : notFound('Person');
});

// "Record a decision" in the Consent vault: consent given or withdrawn by phone or on paper.
route('POST', '/consent/admin-event', ({ body }) => {
  const principal = db.principals.find((candidate) => candidate.id === body.principal_id);
  if (!principal) return notFound('Person');
  const known = db.purposes.some((purpose) => purpose.application_id === principal.application_id && purpose.key === body.purpose_key);
  if (!known) return fail(400, 'VALIDATION_ERROR', "This purpose does not belong to the person's application");
  if (!['accepted', 'withdrawn'].includes(body.decision)) return fail(400, 'VALIDATION_ERROR', 'Choose accepted or withdrawn');
  if (!String(body.note || '').trim()) return fail(400, 'VALIDATION_ERROR', 'Write why this decision is being recorded');
  principal.events.push({
    purpose_key: body.purpose_key, decision: body.decision, occurred_at: new Date().toISOString(),
    screen_id: null, screen_version: null, channel: 'admin', language: 'en'
  });
  recordAudit('consent.admin_event', 'consent_events', principal.external_user_id, null, { purpose_key: body.purpose_key, decision: body.decision, note: body.note.trim() });
  return created({ ok: true });
});

route('GET', '/consent/purposes/:key/principals', ({ params, query }) => ok(purposePrincipals(applicationIdOf(query), params.key, query)));

route('GET', '/consent/pii/:code/principals', ({ params, query }) => ok(piiPrincipals(applicationIdOf(query), params.code, query)));

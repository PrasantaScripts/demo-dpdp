// Policy documents (Notice design → Policies & legal): save, draft with
// "AI", translate and publish. The rules are the server's
// (policiesController.js): the texts come from demo/policyWriter.js.
import { DOCUMENT_KINDS, POLICY_TITLES, isAllowedPolicyUrl, publishBlockers } from '@/lib/policies.js';
import { route, ok, fail, notFound } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { AI_RATES } from '../../data/settings.js';
import { applicationIdOf } from '../../pages/shared.js';
import { POLICY_KINDS, legitimateUsesOf, policyFacts, policyOf, publicPolicy } from '../../pages/policies.js';
import { policyTitle, translatePolicyBody, writePolicyBody } from '../../policyWriter.js';
import { NO_SAMPLE_TRANSLATION } from '../../writer.js';
import { recordAudit } from '../auditLog.js';

function documentFor(params, applicationId) {
  return POLICY_KINDS.includes(params.kind) ? policyOf(applicationIdOf({ application_id: applicationId }), params.kind) : null;
}

// An edit to a published document waits for the next version.
function markEdited(document) {
  document.updated_on = new Date().toISOString();
  if (document.version > 0) document.has_unpublished_changes = true;
}

// New English drops the other languages, so an old translation is never published with it.
function setEnglish(document, body) {
  document.title_by_language = { en: POLICY_TITLES[document.kind] };
  document.body_by_language = { en: body };
  document.languages = ['en'];
}

route('GET', '/policies', ({ query }) => {
  const applicationId = applicationIdOf(query);
  return ok(POLICY_KINDS.map((kind) => publicPolicy(policyOf(applicationId, kind))));
});

route('PUT', '/policies/:kind', ({ params, body }) => {
  const document = documentFor(params, body.application_id);
  if (!document) return notFound('Document');
  if (body.url && !isAllowedPolicyUrl(body.url)) {
    return fail(400, 'VALIDATION_ERROR', 'Use a link that starts with https://', [{ field: 'url', message: 'https://' }]);
  }
  if (body.enabled !== undefined) document.enabled = Boolean(body.enabled);
  if (body.source !== undefined) document.source = body.source;
  if (body.url !== undefined) document.url = body.url || null;
  if (body.body !== undefined && body.body !== document.body_by_language.en) setEnglish(document, body.body);
  if (body.cookie_rows !== undefined) document.cookie_rows = body.cookie_rows.map((row) => ({ ...row }));
  markEdited(document);
  return ok(publicPolicy(document));
});

route('POST', '/policies/:kind/generate', ({ params, body }) => {
  const document = documentFor(params, body.application_id);
  if (!document) return notFound('Document');
  if (!DOCUMENT_KINDS.includes(document.kind)) return fail(400, 'VALIDATION_ERROR', 'The uses without consent come from the purposes, not from the AI');
  if (document.kind === 'cookies' && document.cookie_rows.length === 0) {
    return fail(400, 'VALIDATION_ERROR', 'List the cookies and trackers your site uses first — the AI writes only about those');
  }
  const text = writePolicyBody(document.kind, policyFacts(document), 'en');
  setEnglish(document, text);
  document.source = 'text';
  document.generated = { by: 'ai', model: AI_RATES.model, generated_at: new Date().toISOString(), original: text };
  markEdited(document);
  db.aiGenerations.push({
    id: newId('gen'), days: 0, user: DEMO_USER.id, application_id: document.application_id, purpose_key: document.kind,
    attempts: 1, outcome: 'ok', input_tokens: 4200 + text.length, output_tokens: Math.round(text.length / 3)
  });
  recordAudit('policy.generated', 'policy_documents', document.kind, null, { kind: document.kind });
  return ok(publicPolicy(document));
});

route('POST', '/policies/:kind/restore-original', ({ params, body }) => {
  const document = documentFor(params, body.application_id);
  if (!document) return notFound('Document');
  if (!document.generated?.original) return fail(409, 'STATE_TRANSITION_INVALID', 'There is no AI draft to go back to');
  setEnglish(document, document.generated.original);
  markEdited(document);
  return ok(publicPolicy(document));
});

route('POST', '/policies/:kind/translate', ({ params, body }) => {
  const document = documentFor(params, body.application_id);
  if (!document) return notFound('Document');
  const facts = policyFacts(document);
  const done = [];
  for (const language of body.languages || []) {
    if (language === 'en') continue;
    const text = translatePolicyBody(document.kind, facts, document.body_by_language.en, language);
    if (!text) continue;
    document.body_by_language = { ...document.body_by_language, [language]: text };
    document.title_by_language = { ...document.title_by_language, [language]: policyTitle(document.kind, language) };
    done.push(language);
  }
  // Say so rather than report a translation that did not happen.
  if (done.length === 0) return fail(422, 'TRANSLATION_UNAVAILABLE', NO_SAMPLE_TRANSLATION);
  document.languages = ['en', ...new Set([...document.languages, ...done].filter((language) => language !== 'en'))];
  markEdited(document);
  db.translationUses.push({
    id: newId('use'), days: 0, feature: 'policy_translation', kind: 'translation', user: DEMO_USER.id,
    application_id: document.application_id, ref_code: document.kind, languages: done,
    requests: done.length, characters: document.body_by_language.en.length * done.length
  });
  return ok(publicPolicy(document));
});

route('POST', '/policies/:kind/publish', ({ params, body }) => {
  const document = documentFor(params, body.application_id);
  if (!document) return notFound('Document');
  const uses = legitimateUsesOf(document.application_id);
  const problems = publishBlockers(document, uses);
  if (problems.length > 0) return fail(400, 'VALIDATION_ERROR', problems.join('. '));
  const now = new Date().toISOString();
  document.version += 1;
  document.has_unpublished_changes = false;
  document.updated_on = now;
  document.published = {
    version: document.version, published_at: now, published_by_name: DEMO_USER.name,
    enabled: document.enabled, source: document.source, url: document.source === 'link' ? document.url : null,
    title_by_language: { ...document.title_by_language }, body_by_language: { ...document.body_by_language },
    uses: document.kind === 'legitimate_uses' ? uses : []
  };
  recordAudit('policy.published', 'policy_documents', document.kind, { version: document.version - 1 }, { version: document.version, enabled: document.enabled });
  return ok(publicPolicy(document));
});

// Settings: analysis runs, API keys, webhooks, audit log, retention and AI.
// Every secret handed out here is an obviously fake placeholder.
import { route, ok, created, noContent, fail, notFound } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { AI_RATES } from '../../data/settings.js';
import { listAnalysisRuns, aiUsageReport } from '../../pages/reports.js';
import { recordAudit as audit } from '../auditLog.js';

function fakeSecret(prefix) {
  return `${prefix}_DEMO_ONLY_not_a_real_secret`;
}

// --- Analysis runs ------------------------------------------------------------

route('GET', '/analysis-runs', ({ query }) => {
  const runs = listAnalysisRuns(query.application_id || '');
  const limit = Number(query.limit || 25);
  return ok(runs.slice(0, limit), { meta: { page: 1, limit, total: runs.length } });
});

// --- API keys -----------------------------------------------------------------

function publicKey(key) {
  const { application_id, ...rest } = key;
  return { ...rest };
}

route('GET', '/applications/:id/api-keys', ({ params }) => {
  const keys = db.apiKeys.filter((key) => key.application_id === params.id);
  return ok(keys.map(publicKey), { meta: { page: 1, limit: 100, total: keys.length } });
});

route('POST', '/applications/:id/api-keys', ({ params, body }) => {
  const key = {
    id: newId('key'),
    application_id: params.id,
    name: String(body.name || 'New key').trim(),
    type: body.type === 'ingest' ? 'ingest' : 'sdk',
    key_prefix: `demo_${Math.random().toString(36).slice(2, 6)}`,
    status: 'active',
    expires_at: body.expires_at || null,
    retention_until: null,
    last_used_at: null
  };
  db.apiKeys.unshift(key);
  audit('api_key.created', 'api_keys', key.key_prefix, null, { name: key.name, type: key.type });
  // `name` at the top level lets the "Key created" dialog name the key.
  return created({ api_key: publicKey(key), secret: fakeSecret(key.key_prefix), name: key.name });
});

route('POST', '/api-keys/:id/rotate', ({ params, body }) => {
  const oldKey = db.apiKeys.find((key) => key.id === params.id);
  if (!oldKey) return notFound('API key');
  oldKey.status = 'revoked';
  const newKey = {
    ...oldKey,
    id: newId('key'),
    name: `${oldKey.name} (rotated)`,
    key_prefix: `demo_${Math.random().toString(36).slice(2, 6)}`,
    status: 'active',
    expires_at: body.expires_at || oldKey.expires_at,
    last_used_at: null
  };
  db.apiKeys.unshift(newKey);
  audit('api_key.rotated', 'api_keys', newKey.key_prefix, { key_prefix: oldKey.key_prefix }, { key_prefix: newKey.key_prefix });
  return ok({ api_key: publicKey(newKey), secret: fakeSecret(newKey.key_prefix), name: newKey.name });
});

route('POST', '/api-keys/:id/revoke', ({ params }) => {
  const key = db.apiKeys.find((candidate) => candidate.id === params.id);
  if (!key) return notFound('API key');
  key.status = 'revoked';
  audit('api_key.revoked', 'api_keys', key.key_prefix, { status: 'active' }, { status: 'revoked' });
  return ok(publicKey(key));
});

// --- Webhooks -----------------------------------------------------------------

route('GET', '/webhook-endpoints', () => ok(db.webhookEndpoints.map((endpoint) => ({ ...endpoint }))));

route('POST', '/webhook-endpoints', ({ body }) => {
  const endpoint = {
    id: newId('hook'),
    application_id: body.application_id,
    url: String(body.url || '').trim(),
    events: [...(body.events || [])],
    status: 'active'
  };
  db.webhookEndpoints.push(endpoint);
  audit('webhook.endpoint_changed', 'webhook_endpoints', endpoint.url, null, { events: endpoint.events });
  return created({ endpoint: { ...endpoint }, secret: fakeSecret('whsec'), url: endpoint.url });
});

route('DELETE', '/webhook-endpoints/:id', ({ params }) => {
  db.webhookEndpoints = db.webhookEndpoints.filter((endpoint) => endpoint.id !== params.id);
  return noContent();
});

route('GET', '/webhook-deliveries', ({ query }) => {
  const deliveries = db.webhookDeliveries.filter((delivery) => !query.endpoint_id || delivery.endpoint_id === query.endpoint_id);
  return ok(deliveries.map((delivery) => ({ ...delivery })));
});

// --- Audit log ----------------------------------------------------------------

route('GET', '/audit-log', ({ query }) => {
  let entries = db.auditEntries;
  if (query.action) entries = entries.filter((entry) => entry.action === query.action);
  if (query.from) entries = entries.filter((entry) => entry.timestamp.slice(0, 10) >= query.from);
  if (query.to) entries = entries.filter((entry) => entry.timestamp.slice(0, 10) <= query.to);
  return ok(entries.slice(0, 200), { meta: { page: 1, limit: 200, total: entries.length } });
});

// --- Retention violations --------------------------------------------------------

route('GET', '/retention-violations', ({ query }) => {
  let violations = db.retentionViolations;
  if (query.status) violations = violations.filter((violation) => violation.status === query.status);
  if (query.source_collection) violations = violations.filter((violation) => violation.source_collection === query.source_collection);
  return ok(violations.map((violation) => ({ ...violation })));
});

function resolveOne(id, comment) {
  const violation = db.retentionViolations.find((candidate) => candidate._id === id);
  if (!violation) return { error: { code: 'NOT_FOUND', message: 'Retention violation not found' } };
  if (violation.status === 'resolved') {
    return { error: { code: 'STATE_TRANSITION_INVALID', message: `${violation.code || violation.source_id} is already resolved` } };
  }
  violation.status = 'resolved';
  violation.resolved_at = new Date().toISOString();
  violation.resolved_by = DEMO_USER.id;
  violation.resolve_comment = comment || '';
  return { record: { ...violation } };
}

route('POST', '/retention-violations/:id/resolve', ({ params, body }) => {
  const outcome = resolveOne(params.id, body.comment);
  if (outcome.error) return fail(outcome.error.code === 'NOT_FOUND' ? 404 : 409, outcome.error.code, outcome.error.message);
  return ok(outcome.record);
});

route('POST', '/retention-violations/bulk/resolve', ({ body }) => {
  const results = [];
  for (const id of body.ids || []) {
    const outcome = resolveOne(id, body.comment);
    if (outcome.error) results.push({ id, ok: false, error: outcome.error });
    else results.push({ id, ok: true, record: outcome.record });
  }
  const succeeded = results.filter((result) => result.ok).length;
  return ok({ results, succeeded, failed: results.length - succeeded });
});

// --- AI -----------------------------------------------------------------------

route('GET', '/ai/status', () => ok({
  available: true,
  provider: AI_RATES.provider,
  model: AI_RATES.model,
  region: AI_RATES.region,
  rates: {
    input_per_m_usd: AI_RATES.input_per_m_usd,
    cached_input_per_m_usd: AI_RATES.cached_input_per_m_usd,
    output_per_m_usd: AI_RATES.output_per_m_usd,
    usd_to_inr: AI_RATES.usd_to_inr
  },
  notice_languages: ['hi', 'bn']
}));

route('GET', '/ai/usage', () => ok(aiUsageReport()));


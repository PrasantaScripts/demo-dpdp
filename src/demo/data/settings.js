// Records behind the Settings tabs. All keys, secrets and URLs are fake and
// obviously so ("demo_…", "*.example"). Dates are days ago unless noted.
import { APP_STORE, APP_REWARDS, APP_SELLER, CUSTOM_ROLE_CONSENT_DESK } from './company.js';

// --- Roles -----------------------------------------------------------------
// The permission catalogue, in the app's own wording (labels, which built-in
// roles have each permission, and which ones only an Organization Admin holds).
export const PERMISSION_CATALOGUE = [
  { key: 'org_settings', label: 'Organization settings', locked: true, roles: ['OrgAdmin'] },
  { key: 'applications_manage', label: 'Create or delete applications', locked: true, roles: ['OrgAdmin'] },
  { key: 'users_manage', label: 'Add users and reset passwords', locked: false, roles: ['OrgAdmin', 'DPO'] },
  { key: 'roles_manage', label: "Change someone's role or permissions", locked: true, roles: ['OrgAdmin'] },
  { key: 'api_keys', label: 'SDK / API keys', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'content_edit', label: 'Create and edit consent screens and notices', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'request_approval', label: 'Ask for approval', locked: false, roles: ['AppAdmin', 'SupportAgent'] },
  { key: 'final_approval', label: 'Final approval of a consent screen or notice', locked: false, roles: ['OrgAdmin', 'DPO'] },
  { key: 'consent_record', label: 'Record or withdraw a consent by hand', locked: false, roles: ['DPO', 'SupportAgent'] },
  { key: 'dsar', label: 'DSAR requests', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin', 'SupportAgent'] },
  { key: 'vendors_manage', label: 'Manage vendors', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'vendor_documents', label: 'Upload vendor documents', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin'] },
  { key: 'audit_log', label: 'Audit log', locked: false, roles: ['OrgAdmin', 'DPO', 'AppAdmin', 'SupportAgent'] }
];

export const CUSTOM_ROLES = [
  { id: CUSTOM_ROLE_CONSENT_DESK, name: 'Consent desk', permissions: ['consent_record', 'dsar'] }
];

// --- API keys --------------------------------------------------------------
// expires / retention / last_used: days from today (negative = past).
export const API_KEYS = [
  { id: 'key-store-sdk', application_id: APP_STORE, name: 'Store web SDK', type: 'sdk', key_prefix: 'demo_k1Ab', status: 'active', expires: 64, retention: 794, last_used: 0 },
  { id: 'key-store-ingest', application_id: APP_STORE, name: 'Lineage scanner upload', type: 'ingest', key_prefix: 'demo_k7Qz', status: 'active', expires: 18, retention: 748, last_used: -2 },
  { id: 'key-store-old', application_id: APP_STORE, name: 'Store web SDK (2025)', type: 'sdk', key_prefix: 'demo_k0Lm', status: 'revoked', expires: -30, retention: 700, last_used: -95 },
  { id: 'key-rewards-sdk', application_id: APP_REWARDS, name: 'Rewards app SDK', type: 'sdk', key_prefix: 'demo_k3Rw', status: 'active', expires: 120, retention: 850, last_used: -1 },
  { id: 'key-seller-sdk', application_id: APP_SELLER, name: 'Seller Hub SDK', type: 'sdk', key_prefix: 'demo_k5Sh', status: 'active', expires: 200, retention: 930, last_used: -3 }
];

// --- Webhooks --------------------------------------------------------------
export const WEBHOOK_ENDPOINTS = [
  { id: 'hook-ticketing', application_id: APP_STORE, url: 'https://hooks.bazaarika.example/dsar', events: ['dsar.created', 'dsar.responded', 'dsar.overdue'], status: 'active' },
  { id: 'hook-crm', application_id: APP_REWARDS, url: 'https://crm.bazaarika.example/privacy-events', events: ['dsar.created', 'dsar.status_changed'], status: 'active' }
];

// created: days ago. response_code null while a retry is pending.
export const WEBHOOK_DELIVERIES = [
  { id: 'delivery-01', endpoint_id: 'hook-ticketing', event: 'dsar.overdue', attempt: 1, status: 'delivered', response_code: 200, created: 4 },
  { id: 'delivery-02', endpoint_id: 'hook-ticketing', event: 'dsar.created', attempt: 1, status: 'delivered', response_code: 200, created: 20 },
  { id: 'delivery-03', endpoint_id: 'hook-ticketing', event: 'dsar.created', attempt: 2, status: 'delivered', response_code: 200, created: 35 },
  { id: 'delivery-04', endpoint_id: 'hook-ticketing', event: 'dsar.responded', attempt: 3, status: 'failed', response_code: 503, created: 40 },
  { id: 'delivery-05', endpoint_id: 'hook-crm', event: 'dsar.status_changed', attempt: 1, status: 'delivered', response_code: 200, created: 49 }
];

// --- Audit log -------------------------------------------------------------
// actor: a user id, or null for the system.
export const AUDIT_ENTRIES = [
  { id: 'audit-01', days: 0.2, actor: null, action: 'dsar.status_changed', collection: 'dsar_requests', code: 'DSAR-2026-118', before: { status: 'in_progress' }, after: { status: 'overdue' } },
  { id: 'audit-02', days: 2, actor: null, action: 'analysis_run.activated', collection: 'analysis_runs', code: 'run-store-0612', before: null, after: { status: 'active' } },
  { id: 'audit-03', days: 2, actor: 'user-rohan', action: 'notice.approval_requested', collection: 'notices', code: 'NTC-004', before: { approval: 'none' }, after: { approval: 'pending' } },
  { id: 'audit-04', days: 6, actor: 'user-rohan', action: 'screen.translated', collection: 'consent_screens', code: 'SCR-003', before: null, after: { languages: ['en'] } },
  { id: 'audit-05', days: 7, actor: 'user-aparna', action: 'incident.triaged', collection: 'incidents', code: 'INC-2026-001', before: { status: 'open' }, after: { status: 'acknowledged' } },
  { id: 'audit-06', days: 12, actor: 'user-meera', action: 'incident.triaged', collection: 'incidents', code: 'INC-2026-038', before: { status: 'open' }, after: { status: 'acknowledged' } },
  { id: 'audit-07', days: 20, actor: 'user-deepak', action: 'dsar.created', collection: 'dsar_requests', code: 'DSAR-2026-141', before: null, after: { type: 'Access', source: 'in_app' } },
  { id: 'audit-08', days: 25, actor: 'user-aparna', action: 'dsar.status_changed', collection: 'dsar_requests', code: 'DSAR-2026-112', before: { status: 'in_progress' }, after: { status: 'responded' } },
  { id: 'audit-15', days: 28, actor: 'user-aparna', action: 'policy.published', collection: 'policy_documents', code: 'cookies', before: { version: 0 }, after: { version: 1, enabled: true } },
  { id: 'audit-09', days: 31, actor: 'user-meera', action: 'api_key.created', collection: 'api_keys', code: 'demo_k7Qz', before: null, after: { name: 'Lineage scanner upload', type: 'ingest' } },
  { id: 'audit-10', days: 40, actor: 'user-aparna', action: 'notice.published', collection: 'notices', code: 'NTC-002', before: { version: 0 }, after: { version: 1 } },
  { id: 'audit-11', days: 45, actor: 'user-meera', action: 'user.invited', collection: 'users', code: 'sneha.ghosh@example.com', before: null, after: { role: 'Consent desk' } },
  { id: 'audit-12', days: 68, actor: 'user-meera', action: 'screen.published', collection: 'consent_screens', code: 'SCR-002', before: { version: 0 }, after: { version: 1 } },
  { id: 'audit-13', days: 90, actor: 'user-meera', action: 'role.created', collection: 'custom_roles', code: 'Consent desk', before: null, after: { permissions: ['consent_record', 'dsar'] } },
  { id: 'audit-14', days: 95, actor: 'user-meera', action: 'api_key.revoked', collection: 'api_keys', code: 'demo_k0Lm', before: { status: 'active' }, after: { status: 'revoked' } }
];

// --- Retention violations --------------------------------------------------
// retention_until: days from today (negative = already past); detected: days ago.
export const RETENTION_VIOLATIONS = [
  { id: 'retention-01', application_id: APP_STORE, source_collection: 'consent_events', source_id: 'event-00a91f', code: null, retention_until: -12, detected: 11, status: 'open' },
  { id: 'retention-02', application_id: APP_STORE, source_collection: 'vendor_documents', source_id: 'doc-3e77c2', code: 'DPA-Sahayak-2024.pdf', retention_until: -5, detected: 4, status: 'open' },
  { id: 'retention-03', application_id: APP_STORE, source_collection: 'api_keys', source_id: 'key-store-old', code: 'demo_k0Lm', retention_until: -1, detected: 1, status: 'open' },
  { id: 'retention-04', application_id: APP_REWARDS, source_collection: 'dsar_requests', source_id: 'dsar-0077', code: 'DSAR-2023-077', retention_until: -40, detected: 39, status: 'resolved', resolved: 30, resolved_by: 'user-aparna', comment: 'Request and reply erased after the 3-year retention.' }
];

// --- AI usage --------------------------------------------------------------
// Prices are illustrative. Costs are calculated from tokens and characters.
export const AI_RATES = {
  provider: 'demo', model: 'demo-notice-writer', region: 'ap-south',
  input_per_m_usd: 0.5, cached_input_per_m_usd: 0.1, output_per_m_usd: 2, usd_to_inr: 85
};

export const TRANSLATION_RATES = { translation_inr_per_1k: 2, speech_inr_per_1k: 3 };

// Notice texts written by the AI writer.
export const AI_GENERATIONS = [
  { id: 'gen-01', days: 44, user: 'user-rohan', application_id: APP_STORE, purpose_key: 'order_delivery', attempts: 1, outcome: 'ok', input_tokens: 5200, output_tokens: 1400 },
  { id: 'gen-02', days: 30, user: 'user-farhan', application_id: APP_REWARDS, purpose_key: 'member_surveys', attempts: 2, outcome: 'retried', input_tokens: 9800, output_tokens: 2600 },
  { id: 'gen-03', days: 9, user: 'user-rohan', application_id: APP_STORE, purpose_key: 'customer_support', attempts: 1, outcome: 'ok', input_tokens: 5100, output_tokens: 1300 },
  { id: 'gen-04', days: 4, user: 'user-meera', application_id: APP_STORE, purpose_key: 'recommendations', attempts: 2, outcome: 'checks_failed', input_tokens: 10400, output_tokens: 2900 }
];

// Machine translation and read-aloud audio.
export const TRANSLATION_USES = [
  { id: 'use-01', days: 95, feature: 'notice_translation', kind: 'translation', user: 'user-rohan', application_id: APP_STORE, ref_code: 'NTC-001', languages: ['hi', 'bn'], requests: 2, characters: 1450 },
  { id: 'use-02', days: 41, feature: 'notice_translation', kind: 'translation', user: 'user-rohan', application_id: APP_STORE, ref_code: 'NTC-002', languages: ['hi', 'bn'], requests: 2, characters: 1320 },
  { id: 'use-03', days: 40, feature: 'notice_audio', kind: 'speech', user: 'user-aparna', application_id: APP_STORE, ref_code: 'NTC-002', languages: ['en', 'hi', 'bn'], requests: 3, characters: 1980 },
  { id: 'use-04', days: 6, feature: 'screen_translation', kind: 'translation', user: 'user-rohan', application_id: APP_STORE, ref_code: 'SCR-002', languages: ['hi', 'bn'], requests: 2, characters: 640 },
  { id: 'use-06', days: 28, feature: 'policy_translation', kind: 'translation', user: 'user-aparna', application_id: APP_STORE, ref_code: 'cookies', languages: ['hi', 'bn'], requests: 2, characters: 1900 },
  { id: 'use-05', days: 3, feature: 'notice_translation', kind: 'translation', user: 'user-rohan', application_id: APP_STORE, ref_code: 'NTC-004', languages: ['hi'], requests: 1, characters: 690 }
];

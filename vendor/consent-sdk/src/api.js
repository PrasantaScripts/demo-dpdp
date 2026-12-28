// The only two server calls the SDK makes (specs/consent_screen_flow.md §4).
// Both send X-Api-Key; the server takes tenant and application from the key.

const TIMEOUT_MS = 10000;

// What the SDK uses whenever it has nothing better: no user, no consent, no
// screens. The host application keeps working (PDF §B.1, "Default data").
export function emptyPayload() {
  return { application_name: '', application_id: '', grievance_contact: null, user: null, current_consent: [], screens: [], policies: [], legitimate_uses: [] };
}

// Whatever comes back, hand on the same shape.
function normalisePayload(data) {
  return {
    application_name: typeof data?.application_name === 'string' ? data.application_name : '',
    // The application the key belongs to — sent back with every consent.
    application_id: typeof data?.application_id === 'string' ? data.application_id : '',
    // S.6(3): who to contact about a grievance, shown under the rights line.
    grievance_contact: data && typeof data.grievance_contact === 'object' ? data.grievance_contact : null,
    user: data && data.user ? data.user : null,
    current_consent: Array.isArray(data?.current_consent) ? data.current_consent : [],
    screens: Array.isArray(data?.screens) ? data.screens : [],
    // The application's published documents and its uses without consent
    // (2026-12-22), shown in a screen's full view.
    policies: Array.isArray(data?.policies) ? data.policies : [],
    legitimate_uses: Array.isArray(data?.legitimate_uses) ? data.legitimate_uses : []
  };
}

// Gives up after TIMEOUT_MS, so a hung server never hangs the host app.
// (Browsers without AbortSignal.timeout — before 2022 — simply wait.)
function request(url, options) {
  const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(TIMEOUT_MS)
    : undefined;
  return fetch(url, { ...options, signal });
}

// GET /sdk/v1/screens — the user, their current consent, and the published
// screens (notice text inside) in one response. Throws if the call fails; the
// caller falls back to emptyPayload().
/**
 * GET /sdk/v1/screens. Everything but the user is optional: the API key names
 * the application, and left-out filters mean "whatever the CMP has".
 *
 * @param {object} want  { widgetType, languages: string[], screenId }
 */
export async function fetchScreens(config, externalUserId, want = {}) {
  const url = new URL('/sdk/v1/screens', config.baseUrl);
  // Sent only when the host app named one: the server checks it against the key.
  if (config.applicationId) url.searchParams.set('application_id', config.applicationId);
  url.searchParams.set('external_user_id', externalUserId);
  if (want.widgetType) url.searchParams.set('widget_type', want.widgetType);
  if (want.languages?.length) url.searchParams.set('languages', want.languages.join(','));
  if (want.screenId) url.searchParams.set('screen_id', want.screenId);

  const response = await request(url, { method: 'GET', headers: { 'X-Api-Key': config.apiKey } });
  if (!response.ok) throw new Error(`GET /sdk/v1/screens failed with ${response.status}`);
  return normalisePayload(await response.json());
}

// GET /sdk/v1/policies/:kind?language= — one published document's text, when
// the person opens it (2026-12-22). Throws if the call fails; the reader says so.
export async function fetchPolicy(config, kind, language) {
  const url = new URL(`/sdk/v1/policies/${encodeURIComponent(kind)}`, config.baseUrl);
  if (language) url.searchParams.set('language', language);
  const response = await request(url, { method: 'GET', headers: { 'X-Api-Key': config.apiKey } });
  if (!response.ok) throw new Error(`GET /sdk/v1/policies/${kind} failed with ${response.status}`);
  return response.json();
}

// POST /sdk/v1/consents — submit or withdraw. Never throws for an HTTP
// error: returns { ok, status, data } so the screen can react (409
// VERSION_STALE, etc.). Throws only when the network itself fails.
export async function postConsents(config, body, idempotencyKey) {
  const url = new URL('/sdk/v1/consents', config.baseUrl);
  const response = await request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': config.apiKey,
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify(body)
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data };
}

// Policy documents and lawful basis, as the web app shows them (2026-12-22).
// The server's lists are server/src/constants/policies.js and
// server/src/constants/lawfulBasis.js; these are the same values with the
// words the pages use.

export const DOCUMENT_KINDS = Object.freeze(['privacy', 'terms', 'cookies']);

export const POLICY_TITLES = Object.freeze({
  privacy: 'Privacy policy',
  terms: 'Terms & conditions',
  cookies: 'Cookie policy',
  legitimate_uses: 'Uses without consent'
});

// One line under each document's title on the Policies & legal page.
export const POLICY_DESCRIPTIONS = Object.freeze({
  privacy: 'Everything you do with personal data, in one place. The AI can draft it from your published notices, purposes and legitimate uses.',
  terms: 'The rules for using your service. The AI drafts a template; fill in its [[blanks]] before you publish.',
  cookies: 'The cookies and trackers your site uses. List them first: the AI writes only about those.',
  legitimate_uses: 'Purposes that need no consent under Section 7. Listed on the consent screens for transparency, never as a switch.'
});

const BLANK = /\[\[[^\]\n]{1,60}\]\]/g;

/** The [[blanks]] in a text, each once, in order. */
export function blanksIn(text) {
  const found = [];
  for (const match of String(text || '').match(BLANK) || []) {
    if (!found.includes(match)) found.push(match);
  }
  return found;
}

/** https, or this machine while developing — the server's rule. */
export function isAllowedPolicyUrl(value) {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    return false;
  }
  if (url.protocol === 'https:') return true;
  return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
}

export const LEGITIMATE_USE_CLAUSES = Object.freeze([
  { id: '7(a)', label: 'Given voluntarily for a specified purpose, not objected to' },
  { id: '7(b)', label: 'A subsidy, benefit, service, licence or permit from the State' },
  { id: '7(c)', label: 'A function of the State under law' },
  { id: '7(d)', label: 'A legal obligation to disclose to the State' },
  { id: '7(e)', label: 'A judgment, decree or order, or a contractual claim' },
  { id: '7(f)', label: 'A medical emergency' },
  { id: '7(g)', label: 'Health services during an epidemic' },
  { id: '7(h)', label: 'Safety during a disaster or breakdown of public order' },
  { id: '7(i)', label: 'Employment, or safeguarding the employer' }
]);

/**
 * What stops a document being published — the same checks as the server's
 * publishProblems(), so the Publish button can say why before it is pressed.
 * @returns {string[]} the reasons, empty when it can be published
 */
export function publishBlockers(document, usesNow = []) {
  if (!document.enabled) return [];
  if (document.kind === 'legitimate_uses') {
    return usesNow.length === 0 ? ['Mark at least one purpose as a legitimate use first'] : [];
  }
  if (document.source === 'link') {
    return isAllowedPolicyUrl(document.url) ? [] : ['Add a link that starts with https://'];
  }
  const reasons = [];
  if (!String(document.body_by_language?.en || '').trim()) reasons.push('Write the English text first');
  const blanks = [];
  for (const body of Object.values(document.body_by_language || {})) {
    for (const blank of blanksIn(body)) if (!blanks.includes(blank)) blanks.push(blank);
  }
  if (blanks.length > 0) reasons.push(`Fill in the template blanks first: ${blanks.join(', ')}`);
  return reasons;
}

/**
 * What the consent designer's preview draws from the application's documents,
 * in the shape the SDK gets them (GET /sdk/v1/screens → policies,
 * legitimate_uses; GET /sdk/v1/policies/:kind for a text). The preview shows
 * a screen before it is published, so it shows the documents as they are now:
 * each one switched on that has something to open, and the uses without
 * consent once that list is switched on.
 */
export function previewPolicyOptions(documents) {
  const byKind = {};
  for (const document of documents || []) byKind[document.kind] = document;

  const policies = [];
  for (const kind of DOCUMENT_KINDS) {
    const document = byKind[kind];
    if (!document?.enabled) continue;
    const title = { ...(document.title_by_language || {}) };
    if (!title.en) title.en = POLICY_TITLES[kind];
    if (document.source === 'link') {
      if (isAllowedPolicyUrl(document.url)) policies.push({ kind, source: 'link', url: document.url, title, languages_available: ['en'] });
      continue;
    }
    if (!String(document.body_by_language?.en || '').trim()) continue;
    policies.push({ kind, source: 'text', url: null, title, languages_available: document.languages || ['en'] });
  }

  const uses = byKind.legitimate_uses;
  const legitimateUses = uses?.enabled ? (uses.uses_now || []) : [];

  // The reader's text, in the language being read when it has one, else English.
  function loadPolicy(kind, language) {
    const document = byKind[kind];
    if (!document) return Promise.resolve(null);
    const shown = document.body_by_language?.[language] ? language : 'en';
    return Promise.resolve({
      kind,
      language: shown,
      title: document.title_by_language?.[shown] || POLICY_TITLES[kind],
      body: document.body_by_language?.[shown] || ''
    });
  }

  return { policies, legitimateUses, loadPolicy };
}

/** "Off", "Draft", "Published v2" or "Published v2 · changes not published". */
export function policyStatus(document) {
  if (document.version > 0) {
    const live = `Published v${document.version}`;
    if (document.has_unpublished_changes) return { label: `${live} · changes not published`, tone: 'warning' };
    if (!document.published?.enabled) return { label: `${live} · off`, tone: 'neutral' };
    return { label: live, tone: 'success' };
  }
  if (!document.enabled) return { label: 'Off', tone: 'neutral' };
  return { label: 'Draft', tone: 'neutral' };
}

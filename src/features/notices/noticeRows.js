// The Notice design worklist as data: every row the page shows — a purpose
// with no notice ("gap") or a notice, from the analysis graph or from the
// database — in one shape, so the table, the detail panel and the preview
// never care where a row came from. Pure functions only (no React).
import { SCHEDULED_LANGUAGES, LANG_BY_CODE } from '../../fixtures/languages.js';
import { purposeLookup, normalizePurposeKey } from '../../lib/purposeKey.js';
import { lintNotice, blockingProblems } from '../../lib/noticeLint.js';
import { decodeDisplayText } from '../../lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '../../lib/formatIdentifierLabel.js';
import { PENDING_APPROVAL_LABEL } from '../../lib/statusTone.js';
import { humanise } from './noticeGaps.js';

export const CRUMB = 'Consent-notice coverage & quality · S.5(1) · S.5(2) · S.5(3)';
export const INTRO = 'Notice coverage and design quality under S.5(1) elements, S.5(2) legacy consent, and S.5(3) languages.';

export const nameOf = (code) => LANG_BY_CODE[code]?.name || code;
export const nativeOf = (code) => LANG_BY_CODE[code]?.native || code;

// The scripts that need a `lang` attribute so the right font and line height
// apply (docs/DESIGN.md §4). Every language code is a valid BCP 47 tag, so the
// code itself is the attribute value.
export function langAttributeOf(code) {
  return code && code !== 'en' ? code : undefined;
}

// "1 PII type", "2 PII types" (the old page said "1 PII types").
export function piiCountText(count) {
  return `${count} PII type${count === 1 ? '' : 's'}`;
}

// "English", "English and Hindi", "English, Bengali and Hindi".
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

// A purpose with no notice meets none of the S.5 elements.
const ALL_LACKING = [
  { ok: false, text: 'Describes personal data & purpose', ref: 'S.5(1)(i)' },
  { ok: false, text: 'Explains withdrawal & grievance path', ref: 'S.5(1)(ii)' },
  { ok: false, text: 'Explains DPBI complaint route', ref: 'S.5(1)(iii)' },
  { ok: false, text: 'English + 22 scheduled languages', ref: 'S.5(3)' }
];

// One rework line per failing check of a graph notice, in the mockup's wording.
function reworkLine(check, row) {
  switch (check.ref) {
    case 'S.5(1)(i)':
      return row.pii.length === 0
        ? 'Link this notice to the consents it covers, so it names their personal data (S.5(1)(i)).'
        : 'Expand the notice to name every personal-data item and the purpose it serves (S.5(1)(i)).';
    case 'S.5(1)(ii)':
      return 'Add the withdrawal route and the Grievance Officer’s contact details (S.5(1)(ii)).';
    case 'S.5(1)(iii)':
      return 'State that the principal may complain to the Data Protection Board of India (S.5(1)(iii)).';
    case 'S.6(1)':
      return 'Split the bundled purposes into itemised consent requests — one affirmative action per purpose (S.6(1)).';
    case 'S.5(2)':
      return 'Dispatch the S.5(2) notice to principals whose consent pre-dates the Act.';
    case 'S.5(3)':
      return 'Commission translations for the remaining Eighth-Schedule languages, with a language selector on the notice (S.5(3)).';
    default:
      return null;
  }
}

// What to do about each failing check: a database notice has the rule's own
// fix text; a graph notice gets the mockup's wording.
export function reworkLines(row) {
  if (!row?.checks) return [];
  const lines = [];
  for (const check of row.checks) {
    if (check.ok) continue;
    if (row.source === 'db') {
      if (check.level !== 'info' && check.fix) lines.push(check.fix);
    } else {
      const line = reworkLine(check, row);
      if (line) lines.push(line);
    }
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Languages and translation state of a database notice
// ---------------------------------------------------------------------------

// Every language the notice has text in — any of the 23, in list order.
function authoredLanguages(notice) {
  const body = notice.body_by_language || {};
  return SCHEDULED_LANGUAGES.map((language) => language.code).filter((code) => (body[code] || '').trim());
}

// The languages the notice is offered in, as the picker's { code: true } map.
export function offeredMap(notice) {
  const map = { en: true };
  for (const code of notice?.translation_languages || []) map[code] = true;
  return map;
}

// Done on the server: has text, and still matches the English. Same rule as
// the server's isTranslated() (noticesController.js).
export function noticeLanguageDone(notice, language) {
  if (!(notice?.body_by_language?.[language] || '').trim()) return false;
  return notice.translations?.[language]?.status !== 'stale';
}

export function noticeLanguageStale(notice, language) {
  return !!(notice?.body_by_language?.[language] || '').trim() && notice.translations?.[language]?.status === 'stale';
}

// What the Sections 5 and 6 checks are run against: the notice's real Purpose
// record, exactly as the server looks it up — never the shared catalogue, which
// the server does not know, or the page and the server could disagree.
function lintPurposeOf(purpose) {
  if (purpose?.source !== 'purpose') return null;
  return { title: purpose.title, pii: purpose.pii || [], retention: purpose.retention || '' };
}

// The rule results (lib/noticeLint.js, the server's own file) as checklist rows.
function checklistRows(results) {
  return results.map((result) => ({
    id: result.id, ok: result.pass, level: result.level, ref: result.ref, text: result.label, detail: result.why, fix: result.fix
  }));
}

// "N5 Gives a real contact…; N6 …" — for a button's tooltip.
export function blockerList(blockers) {
  return blockers.map((blocker) => `${blocker.id} ${blocker.label}`).join('; ');
}

// The checks on an editor's current text, so it can say what to fix before
// the edit is sent for approval.
export function editorBlockersOf(row, bodies, offered) {
  if (!row?.notice) return [];
  return blockingProblems(lintNotice({
    ...row.notice,
    body_by_language: bodies,
    translation_languages: SCHEDULED_LANGUAGES.map((language) => language.code).filter((code) => offered[code])
  }, row.lintPurpose));
}

// ---------------------------------------------------------------------------
// Where a notice stands (§3.4): draft → pending approval → approved → published.
// A published notice keeps the approval of its current version, so
// "approved" means approved AND not published yet.
// ---------------------------------------------------------------------------

export function isReadyToPublish(notice) {
  return notice?.approval?.status === 'approved' && notice.has_unpublished_changes !== false;
}

function noticeStatusLabel(notice) {
  if (notice.approval?.status === 'pending') return 'pending approval';
  if (isReadyToPublish(notice)) return 'approved';
  return notice.status === 'published' ? 'published' : 'draft';
}

// The worklist's segmented views (2026-11-16): one per state, in the order a
// notice moves through them. Only views with rows are shown (All always).
export const WORKLIST_VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'needs', label: 'Needs a notice' },
  { id: 'draft', label: 'Draft' },
  { id: 'pending', label: PENDING_APPROVAL_LABEL },
  { id: 'approved', label: 'Approved' },
  { id: 'published', label: 'Published' }
];

const STATE_KEY_OF_STATUS = { draft: 'draft', 'pending approval': 'pending', approved: 'approved', published: 'published' };

// Each state's words and the status its badge colour comes from (statusTone):
// grey, amber, blue, green — one tone per step, as before the redesign.
// "Approved" is a step still in motion (it waits to be published), so it takes
// the "in progress" tone rather than the green of a live notice.
export const STATE_BADGE = {
  needs: { label: 'Needs a notice', toneStatus: 'missing' },
  draft: { label: 'Draft', toneStatus: 'draft' },
  pending: { label: PENDING_APPROVAL_LABEL, toneStatus: 'pending_approval' },
  approved: { label: 'Approved', toneStatus: 'in_progress' },
  published: { label: 'Published', toneStatus: 'published' }
};

// What the consent-catalogue sync changed in the purpose's processing activity,
// in words (2026-11-27). The notice itself is left as it is.
const SOURCE_FIELD_WORDS = {
  title: 'its name', pii_types: 'the personal data it uses', ropa_activity: 'its description',
  recipients: 'who receives the data'
};

// A warning row (it does not block approval) when the analysis graph changed
// the purpose since this notice was written; cleared by editing or republishing.
function sourceChangeRow(notice) {
  const change = notice.source_change;
  if (!change) return null;
  const day = String(change.detected_at || '').slice(0, 10);
  const changedFields = (change.fields || []).map((field) => SOURCE_FIELD_WORDS[field] || field).join(', ');
  const detail = change.reason === 'removed'
    ? `The processing activity behind this purpose is no longer in the analysis graph (seen ${day}).`
    : `The processing activity changed in the analysis graph on ${day}: ${changedFields || 'its details'}.`;
  return {
    id: 'SRC', ok: false, level: 'warn', ref: 'S.5(1)',
    text: 'Still matches its purpose in the analysis graph',
    detail,
    fix: 'Review the text against the purpose and edit it, or write it again.'
  };
}

// ---------------------------------------------------------------------------
// Row builders
// ---------------------------------------------------------------------------

function graphGapRow(gap, appName) {
  const pii = gap.pii || gap.covers?.pii || [];
  // The purpose a notice for this gap will be filed under. Keyed from the
  // activity name, not the graph's consent_key: consent keys can be terse
  // ("authentication") and match nothing in the catalogue, which is how a
  // notice ends up orphaned with 0 PII.
  const purposeKey = normalizePurposeKey(gap.key);
  return {
    id: `gap:graph:${gap.key}`,
    kind: 'gap', source: 'graph', stateKey: 'needs', appName,
    key: gap.key, matchKeys: [gap.key, gap.consent_key].filter(Boolean),
    // The graph gives the activity's identifier ("CustomerAccountRegistration").
    title: formatIdentifierLabel(gap.key), rawKey: gap.key, ropa: gap.ropa || '',
    pii,
    items: gap.items || [],
    purposeText: decodeDisplayText(gap.covers?.purpose || ''),
    datastores: decodeDisplayText(gap.covers?.datastores || '') || '—',
    recipients: decodeDisplayText(gap.covers?.recipients || '') || '—',
    retention: gap.retention || '',
    about: decodeDisplayText(gap.about || ''), lacks: gap.lacks || ALL_LACKING,
    languages: [], code: null,
    createKey: purposeKey,
    // The graph's own definition. It wins over the shared catalogue, which is
    // generic and may list different data items for the same name.
    seedPurpose: {
      key: purposeKey,
      title: humanise(gap.key),
      pii,
      retention_text: gap.retention || '',
      activity: gap.covers?.purpose || ''
    }
  };
}

function graphNoticeRow(graphNotice, appName, index) {
  const checks = graphNotice.checks || [];
  // Row ids must be unique (they key the table rows and the selection): a
  // graph notice without an id falls back to its name and position.
  const graphId = graphNotice.notice_id || `${graphNotice.key}#${index}`;
  return {
    id: `notice:graph:${graphId}`,
    kind: 'notice', source: 'graph', editable: false, stateKey: 'published', appName,
    key: graphNotice.key, title: decodeDisplayText(graphNotice.key), rawKey: null,
    languages: graphNotice.languages || ['en'], queued: [], audioLangs: [],
    pii: graphNotice.pii || [], items: graphNotice.items || [],
    retention: graphNotice.retention || '', retentionRules: graphNotice.retention_rules || [],
    checks, issues: graphNotice.issue_count ?? checks.filter((check) => !check.ok).length,
    status: 'published', statusLabel: 'published',
    publishedOn: graphNotice.published_on, consentsLinked: graphNotice.consents_linked,
    body: null, code: null, notice: null
  };
}

function databaseGapRow(purpose, appName) {
  const pii = purpose.pii_types || [];
  const label = purpose.title || purpose.key;
  return {
    id: `gap:db:${purpose.key}`,
    kind: 'gap', source: 'db', stateKey: 'needs', appName,
    key: purpose.key, matchKeys: [purpose.key],
    title: label, rawKey: purpose.title ? null : purpose.key, ropa: '',
    pii, items: pii.map((item) => ({ pii: item, purpose: label })),
    purposeText: purpose.ropa_activity ? `${label} (${purpose.ropa_activity})` : label,
    datastores: '—', recipients: '—',
    retention: purpose.retention_text || '',
    about: 'This purpose collects personal data but has no privacy notice. Under S.5(1) every consent request must be preceded or accompanied by a notice — a consent screen carrying this purpose cannot be published until one exists.',
    lacks: ALL_LACKING, createKey: purpose.key,
    languages: [], code: null
  };
}

function databaseNoticeRow(notice, purposeOf, appName) {
  // Real Purpose record first, else the shared catalogue by normalised key —
  // older notices were saved with CamelCase keys that match no record exactly.
  const purpose = purposeOf(notice.purpose_key);
  const pii = purpose?.pii || [];
  const label = purpose?.title || notice.purpose_key;
  const authored = authoredLanguages(notice);
  const lintPurpose = lintPurposeOf(purpose);
  const results = lintNotice(notice, lintPurpose);
  const sourceRow = sourceChangeRow(notice);
  const checks = sourceRow ? [sourceRow, ...checklistRows(results)] : checklistRows(results);
  const blockers = blockingProblems(results);
  const latest = notice.versions?.[notice.versions.length - 1];
  const statusLabel = noticeStatusLabel(notice);
  return {
    id: `notice:db:${notice.id}`,
    kind: 'notice', source: 'db', editable: true, appName,
    stateKey: STATE_KEY_OF_STATUS[statusLabel] || 'published',
    key: notice.purpose_key, title: notice.title, rawKey: null,
    languages: authored.length ? authored : ['en'],
    queued: (notice.translation_languages || []).filter((code) => !authored.includes(code)),
    // Languages with text and a voice (Sarvam text-to-speech), from the server.
    audioLangs: notice.listen_languages || [],
    pii, items: pii.map((item) => ({ pii: item, purpose: label })),
    retention: purpose?.retention || '', retentionRules: [],
    // issues = what must be fixed before approval; warnings do not stop it.
    checks, issues: blockers.length, blockers, lintPurpose,
    warnings: checks.filter((check) => !check.ok && check.level === 'warn').length,
    status: notice.status, statusLabel, publishedOn: latest?.published_at || null,
    purposeSource: purpose?.source || null,
    purposeId: purpose?.id || null,
    sourceChanged: !!sourceRow,
    body: notice.body_by_language?.en || '', code: notice.code, notice
  };
}

/**
 * Every worklist row, in the order the page has always listed them: graph
 * gaps, database gaps, graph notices, database notices.
 * @returns {{ gaps: Object[], published: Object[], rows: Object[], counts: Object<string, number> }}
 */
export function buildWorklist({ graph, notices, purposes, appName }) {
  // Purpose keys come in two spellings (lib/purposeKey.js), so they are
  // compared by their normal spelling — worked out once per key into a Set
  // or Map, not once per purpose × notice pair (2026-12-09).
  const purposeOf = purposeLookup(purposes);
  const keysWithNotice = new Set();
  for (const notice of notices) keysWithNotice.add(normalizePurposeKey(notice.purpose_key));
  const hasDbNotice = (keys) => keys.some((key) => keysWithNotice.has(normalizePurposeKey(key)));

  const dbNoticeRows = notices.map((notice) => databaseNoticeRow(notice, purposeOf, appName));

  // A graph gap disappears once a notice has been written for it here.
  const graphGapRows = (graph?.needs_design || [])
    .map((gap) => graphGapRow(gap, appName))
    .filter((row) => !hasDbNotice(row.matchKeys));

  // A purpose without a notice is listed once: by the graph's gap when the
  // graph reports it, else as a database gap.
  const keysOfGraphGaps = new Set();
  for (const row of graphGapRows) {
    for (const key of row.matchKeys) keysOfGraphGaps.add(normalizePurposeKey(key));
  }
  const dbGapRows = [];
  for (const purpose of purposes) {
    // A legitimate use (S.7) asks for no consent, so it needs no notice.
    if (purpose.lawful_basis === 'legitimate_use') continue;
    const normalKey = normalizePurposeKey(purpose.key);
    if (keysWithNotice.has(normalKey) || keysOfGraphGaps.has(normalKey)) continue;
    dbGapRows.push(databaseGapRow(purpose, appName));
  }

  const gaps = [...graphGapRows, ...dbGapRows];
  const published = [...(graph?.needs_rework || []).map((graphNotice, index) => graphNoticeRow(graphNotice, appName, index)), ...dbNoticeRows];
  const rows = [...gaps, ...published];

  const counts = { all: rows.length };
  for (const row of rows) counts[row.stateKey] = (counts[row.stateKey] || 0) + 1;
  return { gaps, published, rows, counts };
}

// ---------------------------------------------------------------------------
// The detail summary line and the preview
// ---------------------------------------------------------------------------

/**
 * "Published in English, Bengali and Hindi · covers 2 PII types · retention: …"
 * (the old line read "Published in  (Bengali, Hindi)", without English).
 */
export function noticeSummary(row) {
  const nonEnglish = row.languages.filter((code) => code !== 'en');
  let lead = 'Published in English';
  if (row.statusLabel === 'pending approval') lead = 'Pending approval';
  else if (row.statusLabel === 'approved') lead = 'Approved — ready to publish';
  else if (row.status !== 'published') lead = 'Draft — not yet published';
  else if (nonEnglish.length) lead = `Published in ${joinNames(['English', ...nonEnglish.map(nameOf)])}`;
  return [
    lead,
    `covers ${piiCountText(row.pii.length)}`,
    row.retention ? `retention: ${row.retention}` : null,
    nonEnglish.length ? 'design analysis below is in English' : null
  ].filter(Boolean).join(' · ');
}

// "2026-11-13" for anything that is a date, else null. A value no Date can
// read made toISOString() throw and took the whole page down (2026-11-13).
export function dayOf(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : null;
}

// The notice as a data principal would be shown it, built from the record.
//
// A notice written here is shown exactly as written — that text IS what gets
// published. Only a notice with no text of its own (one from the analysis
// graph) has its document generated.
export function previewText(row, org, appName) {
  if (row.source === 'db' && row.body && row.body.trim()) return row.body;
  return publishedArtifact(row, org, appName);
}

function publishedArtifact(row, org, appName) {
  let stamp = row.status === 'published' ? '—' : 'unpublished draft';
  if (dayOf(row.publishedOn)) stamp = dayOf(row.publishedOn);

  const alsoIn = row.languages.filter((code) => code !== 'en');
  const lines = [
    `  PRIVACY NOTICE — ${row.title}`,
    `  Data Fiduciary: ${org || 'your organization'} (${appName || 'application'})   |   Version: ${stamp}   |   Language: English`
  ];
  if (alsoIn.length) lines.push(`  (Also available in: ${alsoIn.map(nameOf).join(', ')})`);
  if (row.queued.length) lines.push(`  (Translation requested: ${row.queued.map(nameOf).join(', ')})`);

  lines.push('', '  WHAT WE COLLECT AND WHY (one purpose per consent — S.5(1)(i), S.6(1)):');
  if (row.items.length === 0) {
    lines.push('    * (no personal data is linked to this notice)');
  } else {
    // Items that share a purpose go on one line, so a six-item consent does
    // not repeat the same sentence six times.
    const byPurpose = new Map();
    for (const item of row.items) {
      if (!byPurpose.has(item.purpose)) byPurpose.set(item.purpose, []);
      byPurpose.get(item.purpose).push(item.pii);
    }
    for (const [purpose, pii] of byPurpose) {
      lines.push(`    * ${pii.join(', ')} — used only for: ${purpose}`);
    }
  }

  lines.push('', '  HOW LONG WE KEEP IT');
  if (row.retentionRules.length > 1) {
    for (const rule of row.retentionRules) lines.push(`    * ${rule.retention} — ${rule.purpose}`);
  } else {
    lines.push(`    ${row.retention || 'As stated in our privacy policy.'}`);
  }

  lines.push(
    '', '  YOUR RIGHTS  [S.11–S.14]',
    '    Access a summary of your data; correct or erase it; withdraw consent at any',
    '    time, as easily as you gave it.  [S.5(1)(ii)]',
    '', '  GRIEVANCE & COMPLAINTS',
    '    Grievance Officer: grievance@example.com',
    '    If unsatisfied, complain to the Data Protection Board of India (DPBI).  [S.5(1)(iii)]'
  );
  return lines.join('\n');
}

/** The preview sheet's subtitle: the facts the preview's own text does not restate. */
export function previewSubtitle(row, shownLang) {
  if (!row || row.kind === 'gap') return '';
  if (row.source === 'graph') return 'As currently published (graph-sourced artifact)';
  const when = dayOf(row.publishedOn);
  return [
    row.code,
    row.status === 'published'
      ? `published v${row.notice?.version}${when ? ` on ${when}` : ''}`
      : row.statusLabel,
    nameOf(shownLang),
    row.status === 'published' && !row.notice?.has_unpublished_changes ? 'exactly as published' : 'current text'
  ].filter(Boolean).join(' · ');
}

/**
 * Retention lives on the purpose record. If the notice's own words no longer
 * state it, the two disagree — the page says so rather than show one silently.
 */
export function hasRetentionMismatch(row) {
  return !!(row && row.kind === 'notice' && row.source === 'db'
    && row.retention && row.body
    && !row.body.toLowerCase().includes(row.retention.toLowerCase()));
}

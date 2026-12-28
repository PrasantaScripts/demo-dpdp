// Records for the command palette (docs/ARCHITECTURE.md §6, decision D-12).
// Pure functions (no React): turning each /ui/<page> payload into search
// records and matching a query. Recent items and searches: recentSearches.js.
//
// A record: { key, group, id, title, subtitle, href }
//   key       unique across all groups ("rca:INC-2026-001")
//   group     one of RECORD_GROUPS' ids
//   id        the code people type (INC-…, DSAR-…, VND-…); may be ''
//   href      the record's screen, with ?sel=<id> so the table selects it
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { clauseHref, formatClause } from '@/lib/formatClause.js';

/** The palette's record groups, in the order they are listed. */
export const RECORD_GROUPS = [
  { id: 'violations', label: 'Violations' },
  { id: 'requests', label: 'Requests' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'ropa', label: 'RoPA activities' },
  { id: 'clauses', label: 'Clauses & controls' },
  { id: 'screens', label: 'Consent screens' },
  { id: 'notices', label: 'Notices' }
];

/**
 * The existing GET /ui/<page> reads that feed records, with the module that
 * owns each. Only enabled modules are ever fetched (D-12). Consent screens
 * are not here: they come from the consent manager's loaded data only.
 */
export const RECORD_PAGES = [
  { page: 'monitor', moduleId: 'monitor' },
  { page: 'rca', moduleId: 'rca' },
  { page: 'dsar', moduleId: 'dsar' },
  { page: 'vendors', moduleId: 'vendors' },
  { page: 'ropa', moduleId: 'ropa' },
  { page: 'clauses', moduleId: 'clauses' },
  { page: 'notices', moduleId: 'notices' }
];

/** At most this many matches are listed per group. */
export const MAX_MATCHES_PER_GROUP = 6;

/** Case-insensitive, Unicode-normalised text for matching (no transliteration). */
export function normalizeForSearch(text) {
  return String(text ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function withSelection(path, id, extraParams = {}) {
  const params = new URLSearchParams(extraParams);
  params.set('sel', id);
  return `${path}?${params.toString()}`;
}

function joinParts(parts) {
  return parts.filter((part) => part !== undefined && part !== null && String(part).trim() !== '').join(' · ');
}

function monitorRecords(data) {
  const records = [];
  for (const violation of data.violations || []) {
    if (!violation?.id) continue;
    records.push({
      key: `monitor:${violation.id}`, group: 'violations', id: violation.id,
      title: decodeDisplayText(violation.title),
      subtitle: joinParts([formatIdentifierLabel(violation.activity), violation.app]),
      href: withSelection('/monitor', violation.id)
    });
  }
  return records;
}

function rcaRecords(data) {
  const records = [];
  for (const incident of data.incidents || []) {
    if (!incident?.id) continue;
    records.push({
      key: `rca:${incident.id}`, group: 'violations', id: incident.id,
      title: decodeDisplayText(incident.title),
      subtitle: joinParts([incident.kind, incident.app, incident.status_line]),
      href: withSelection('/rca', incident.id)
    });
  }
  return records;
}

function dsarRecords(data) {
  const records = [];
  for (const request of data.requests || []) {
    if (!request?.id) continue;
    records.push({
      key: `dsar:${request.id}`, group: 'requests', id: request.id,
      title: request.name || request.id,
      subtitle: joinParts([request.type ? `${request.type} request` : '', request.status]),
      // "All" so a responded request is in the list it opens.
      href: withSelection('/dsar', request.id, { view: 'all' })
    });
  }
  return records;
}

function vendorRecords(data) {
  const records = [];
  for (const vendor of data.vendors || []) {
    if (!vendor?.id) continue;
    records.push({
      key: `vendors:${vendor.id}:${records.length}`, group: 'vendors', id: vendor.id,
      title: vendor.name || vendor.id,
      subtitle: joinParts([vendor.category, vendor.country]),
      href: withSelection('/vendors', vendor.id, { view: 'all' })
    });
  }
  return records;
}

function ropaRecords(data) {
  const records = [];
  for (const record of data.records || []) {
    if (!record?.id) continue;
    records.push({
      key: `ropa:${record.id}`, group: 'ropa', id: record.id,
      title: formatIdentifierLabel(record.activity) || record.id,
      subtitle: joinParts([record.app, record.transfers]),
      href: withSelection('/ropa', record.id)
    });
  }
  return records;
}

// Clause ↔ Control has no row selection: a record opens the register
// searched for it, which leaves that clause (or the clauses a control meets).
function clauseRecords(data) {
  const records = [];
  for (const [controlId, control] of Object.entries(data.controls || {})) {
    records.push({
      key: `control:${controlId}`, group: 'clauses', id: controlId,
      title: control?.name || controlId,
      subtitle: joinParts([control?.type, 'Control']),
      href: `/clauses?q=${encodeURIComponent(controlId)}`
    });
  }
  for (const chapter of data.clauses?.chapters || []) {
    for (const row of chapter.rows || []) {
      if (!row?.clause) continue;
      const clause = formatClause(row.clause);
      records.push({
        key: `clause:${chapter.key}:${row.clause}`, group: 'clauses', id: clause,
        title: row.req || clause,
        subtitle: decodeDisplayText(row.desc),
        href: clauseHref(row.clause)
      });
    }
  }
  return records;
}

// Row ids follow features/notices/noticeRows.js, so ?sel= picks the same row.
function noticeRecords(data) {
  const records = [];
  for (const gap of data.needs_design || []) {
    if (!gap?.key) continue;
    records.push({
      key: `notice:gap:${gap.key}`, group: 'notices', id: '',
      title: formatIdentifierLabel(gap.key),
      subtitle: joinParts(['Needs a notice', gap.ropa]),
      href: withSelection('/notices', `gap:graph:${gap.key}`)
    });
  }
  (data.needs_rework || []).forEach((notice, index) => {
    if (!notice?.key) return;
    const rowId = notice.notice_id || `${notice.key}#${index}`;
    records.push({
      key: `notice:graph:${rowId}`, group: 'notices', id: '',
      title: decodeDisplayText(notice.key),
      subtitle: joinParts(['Published notice', notice.lang]),
      href: withSelection('/notices', `notice:graph:${rowId}`)
    });
  });
  return records;
}

const BUILDERS = {
  monitor: monitorRecords,
  rca: rcaRecords,
  dsar: dsarRecords,
  vendors: vendorRecords,
  ropa: ropaRecords,
  clauses: clauseRecords,
  notices: noticeRecords
};

/** Search records from one /ui/<page> payload; [] for no data or an unknown page. */
export function recordsFromPage(page, data) {
  const build = BUILDERS[page];
  if (!build || !data || typeof data !== 'object') return [];
  return build(data);
}

/**
 * Records from the consent manager's screens table (the records ScreensList
 * builds): one per row, opened through the table's ?sel=.
 */
export function recordsFromScreens(screenRows) {
  const records = [];
  for (const row of screenRows || []) {
    if (!row?.rowId || row.unsaved) continue;
    records.push({
      key: `screen:${row.rowId}`, group: 'screens', id: String(row.rowId),
      title: row.name || String(row.rowId),
      subtitle: joinParts([row.statusText, row.application]),
      href: withSelection('/consent', String(row.rowId))
    });
  }
  return records;
}

/**
 * How well a record matches the query, 0 (no match) to 1. The ID counts
 * most, then the title, then the line under it. Substring match only.
 */
export function matchScore(record, query) {
  const needle = normalizeForSearch(query);
  if (!needle) return 0;
  const id = normalizeForSearch(record.id);
  if (id && id === needle) return 1;
  if (id && id.startsWith(needle)) return 0.95;
  if (id && id.includes(needle)) return 0.9;
  if (normalizeForSearch(record.title).includes(needle)) return 0.75;
  if (normalizeForSearch(record.subtitle).includes(needle)) return 0.5;
  return 0;
}

/**
 * The matching records by group (RECORD_GROUPS order, empty groups left
 * out), best match first, at most `limit` per group.
 * @returns {{ group: { id: string, label: string }, records: Object[] }[]}
 */
export function searchRecords(records, query, limit = MAX_MATCHES_PER_GROUP) {
  if (!normalizeForSearch(query)) return [];
  const byGroup = new Map();
  for (const record of records) {
    const score = matchScore(record, query);
    if (score === 0) continue;
    if (!byGroup.has(record.group)) byGroup.set(record.group, []);
    byGroup.get(record.group).push({ record, score });
  }
  const results = [];
  for (const group of RECORD_GROUPS) {
    const matches = byGroup.get(group.id);
    if (!matches) continue;
    // Array.prototype.sort is stable: equal scores keep the screen's order.
    matches.sort((left, right) => right.score - left.score);
    results.push({ group, records: matches.slice(0, limit).map((match) => match.record) });
  }
  return results;
}

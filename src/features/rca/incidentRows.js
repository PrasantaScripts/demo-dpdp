// Turns the /ui/rca incidents into the rows the Root cause screen shows.
// Pure functions (no React), so the display rules are easy to test.
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { formatClause } from '@/lib/formatClause.js';
import { formatExact } from '@/lib/relativeTime.js';

export const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

const ISO_DAY = /\b(\d{4}-\d{2}-\d{2})\b/;
const DATA_STORE_KINDS = new Set(['db', 'datastore']);

function severityRank(severity) {
  const rank = SEVERITY_RANK[String(severity || '').toLowerCase()];
  return rank === undefined ? Object.keys(SEVERITY_RANK).length : rank;
}

/** The day in "detected 2026-07-21 · reported by …", or null when it has none. */
export function detectedDay(detectedLine) {
  const match = ISO_DAY.exec(String(detectedLine || ''));
  return match ? match[1] : null;
}

/**
 * "detected 2026-07-21 · …" → "Detected 21 Jul 2026 · …": sentence case, and the
 * day in the app's one date format (DESIGN.md §4, review R-16).
 */
export function detectedSentence(detectedLine) {
  const text = decodeDisplayText(detectedLine).trim().replace(ISO_DAY, (isoDay) => formatExact(isoDay) || isoDay);
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/**
 * A title without the list of every PII type the agent put in it (DESIGN.md
 * §11): "Deletion handles City, DateOfBirth, Name data with no encryption"
 * becomes "Deletion handles personal data with no encryption". Only runs of
 * two or more of the incident's own PII types are collapsed; the full list
 * stays in the PII column and the detail panel.
 */
export function shortIncidentTitle(title, piiTypes) {
  const text = decodeDisplayText(title);
  const known = new Set((piiTypes || []).map((pii) => String(pii)));
  if (known.size < 2) return text;

  const words = text.split(' ');
  const output = [];
  let index = 0;
  while (index < words.length) {
    // Collect a run like "City," "DateOfBirth," "Name" of known PII types.
    let runEnd = index;
    while (runEnd < words.length && known.has(words[runEnd].replace(/,$/, ''))) {
      const endsList = !words[runEnd].endsWith(',');
      runEnd += 1;
      if (endsList) break;
    }
    const runLength = runEnd - index;
    if (runLength >= 2) {
      // "… Name data with …" already says "data"; otherwise add it.
      const nextIsData = words[runEnd] === 'data';
      output.push('personal data');
      index = nextIsData ? runEnd + 1 : runEnd;
    } else {
      output.push(words[index]);
      index += 1;
    }
  }
  return output.join(' ');
}

/** Data stores an incident touches: data-store steps of its traces, and lineage sinks. */
function dataStoresOf(incident) {
  const stores = new Set();
  const traces = [incident.trace || []];
  for (const lineage of incident.lineages || []) {
    traces.push(lineage.trace || []);
    for (const sink of lineage.sinks || []) stores.add(String(sink));
  }
  for (const trace of traces) {
    for (const step of trace) {
      if (step && DATA_STORE_KINDS.has(String(step.kind || '').toLowerCase()) && step.name) {
        stores.add(String(step.name));
      }
    }
  }
  return [...stores];
}

/**
 * One table row per incident, plus everything the facets, search and the
 * detail panel need. The raw incident stays on `incident`.
 */
export function toIncidentRow(incident) {
  const piiTypes = (incident.pii || []).filter((pii) => String(pii ?? '').trim() !== '');
  const clausesRaw = (incident.clauses || []).filter(Boolean);
  const clauseLabels = [];
  for (const clause of clausesRaw) {
    const label = formatClause(clause);
    if (!clauseLabels.includes(label)) clauseLabels.push(label);
  }
  const lineageIds = [];
  for (const lineage of incident.lineages || []) {
    if (lineage.id) lineageIds.push(lineage.id);
  }

  const triage = incident.triage || { status: 'open' };
  return {
    id: incident.id,
    ref: incident.ref || '',
    // The DPO's triage (docs/api-additions.md §5.1); no stored triage is "open".
    triage,
    triageStatus: triage.status || 'open',
    // Set only if the server names the incident's application; else the
    // application selected in the shell is the one triage is saved for.
    applicationId: incident.application_id || null,
    title: decodeDisplayText(incident.title),
    shortTitle: shortIncidentTitle(incident.title, piiTypes),
    severity: String(incident.severity || '').toLowerCase(),
    severityRank: severityRank(incident.severity),
    application: incident.app || '',
    issue: incident.kind || '',
    status: incident.status_line || '',
    clauseLabels,
    clausesRaw,
    piiTypes,
    piiLabels: piiTypes.map((pii) => formatIdentifierLabel(pii)),
    detectedOn: detectedDay(incident.detected),
    detectedLine: detectedSentence(incident.detected),
    lineageIds,
    dataStores: dataStoresOf(incident),
    incident
  };
}

/**
 * Rows in the screen's default order: severity first (critical → low), then
 * oldest detection first, so the most serious, longest-open items lead.
 */
export function toSortedIncidentRows(incidents) {
  const rows = [];
  for (const incident of incidents || []) rows.push(toIncidentRow(incident));
  rows.sort((left, right) => {
    if (left.severityRank !== right.severityRank) return left.severityRank - right.severityRank;
    if (left.detectedOn && right.detectedOn && left.detectedOn !== right.detectedOn) {
      return left.detectedOn < right.detectedOn ? -1 : 1;
    }
    return 0;
  });
  return rows;
}

/**
 * Other incidents that share a data store or a lineage with `row`, each with
 * what they share, for the "Related" tab.
 */
export function relatedIncidents(row, allRows) {
  const related = [];
  for (const other of allRows) {
    if (other.id === row.id) continue;
    const sharedStores = other.dataStores.filter((store) => row.dataStores.includes(store));
    const sharedLineages = other.lineageIds.filter((lineageId) => row.lineageIds.includes(lineageId));
    if (sharedStores.length > 0 || sharedLineages.length > 0) {
      related.push({ row: other, sharedStores, sharedLineages });
    }
  }
  return related;
}

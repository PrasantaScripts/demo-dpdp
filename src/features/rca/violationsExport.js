// The violations export (GET /incidents/export, 2026-12-02): the choices of
// the Export dialog, the counts it shows, and saving the file. Pure functions
// apart from saveBlob, so the rules are easy to test.
import { SEVERITY_RANK } from './incidentRows.js';
import { TRIAGE_STATUSES } from './triage.js';

export const EXPORT_FORMATS = [
  { value: 'xlsx', label: 'Excel (.xlsx)' },
  { value: 'pdf', label: 'PDF' }
];

// The three ways to narrow the export, and how each reads a page row.
export const EXPORT_GROUPS = [
  { key: 'kind', legend: 'Issue type', valueOf: (row) => row.issue },
  { key: 'severity', legend: 'Severity', valueOf: (row) => row.severity },
  { key: 'triage', legend: 'Triage status', valueOf: (row) => row.triageStatus }
];

function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/**
 * The options of each group with how many of the page's rows have them:
 * issue types and severities as they occur (severities critical → low), and
 * every triage status, even one no incident has yet.
 * @returns {{ kind: Option[], severity: Option[], triage: Option[] }} Option = { value, label, count }
 */
export function exportOptions(rows) {
  const counts = { kind: new Map(), severity: new Map(), triage: new Map() };
  for (const row of rows) {
    for (const group of EXPORT_GROUPS) {
      const value = group.valueOf(row);
      if (!value) continue;
      counts[group.key].set(value, (counts[group.key].get(value) || 0) + 1);
    }
  }
  const kind = [...counts.kind.entries()]
    .map(([value, count]) => ({ value, label: value, count }))
    .sort((left, right) => left.label.localeCompare(right.label));
  const severity = [...counts.severity.entries()]
    .map(([value, count]) => ({ value, label: capitalize(value), count }))
    .sort((left, right) => (SEVERITY_RANK[left.value] ?? 99) - (SEVERITY_RANK[right.value] ?? 99));
  const triage = TRIAGE_STATUSES.map((status) => ({
    value: status.value, label: status.label, count: counts.triage.get(status.value) || 0
  }));
  return { kind, severity, triage };
}

/** Every option of every group ticked: the starting point of "Choose". */
export function allChosen(options) {
  const chosen = {};
  for (const group of EXPORT_GROUPS) chosen[group.key] = options[group.key].map((option) => option.value);
  return chosen;
}

/** How many of the page's rows the choices export. */
export function exportCount(rows, { scope, chosen }) {
  if (scope === 'all') return rows.length;
  let count = 0;
  for (const row of rows) {
    const passes = EXPORT_GROUPS.every((group) => chosen[group.key].includes(group.valueOf(row)));
    if (passes) count += 1;
  }
  return count;
}

/**
 * The request's query. A group with every option ticked is left out (the
 * server reads no filter as "all"), so "Choose" with nothing unticked asks
 * for the same file as "All violations".
 */
export function exportParams({ applicationId, format, scope, chosen, options }) {
  const params = { application_id: applicationId, format };
  if (scope === 'all') return params;
  for (const group of EXPORT_GROUPS) {
    const ticked = chosen[group.key];
    if (ticked.length < options[group.key].length) params[group.key] = ticked.join(',');
  }
  return params;
}

/** The file name from `Content-Disposition: attachment; filename="…"`, or the fallback. */
export function fileNameFrom(contentDisposition, fallback) {
  const match = /filename="([^"]+)"/.exec(String(contentDisposition || ''));
  return match ? match[1] : fallback;
}

/**
 * The server's message for a failed export. The response was asked for as a
 * Blob, so an error's JSON body arrives as a Blob too and is read here.
 */
export async function exportErrorMessage(error, fallback) {
  const body = error?.response?.data;
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    try {
      const parsed = JSON.parse(await readBlobText(body));
      return parsed?.error?.message || fallback;
    } catch {
      return fallback;
    }
  }
  return body?.error?.message || fallback;
}

// FileReader rather than blob.text(), which some test environments lack.
function readBlobText(blob) {
  return new Promise((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/** Saves a Blob as a download through a temporary object URL and an <a download>. */
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoked after the click has been handled, so the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

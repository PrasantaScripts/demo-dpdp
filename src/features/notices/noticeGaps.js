import { sameKey, normalizePurposeKey } from '../../lib/purposeKey.js';

// The purposes of one application that have no notice yet — what "Generate
// notices" works through when it is started from Settings → Applications.
// The same rules as the "Needs design" list on the Notices page:
//   - a purpose from the analysis graph (needs_design), unless a notice exists
//     under its activity name or its consent key;
//   - a saved Purpose record, unless it has a notice or is the same purpose
//     as a graph one (the graph's description wins: it lists the data items).
// Keys are compared with sameKey, so "UserAuthentication" and
// "user_authentication" are the same purpose.
//
// Each row: { id, source: 'graph'|'db', key, title, piiCount, seedPurpose? },
// where seedPurpose describes a graph purpose that has no record yet.

// "UserAuthentication" → "User authentication"
export function humanise(activityName) {
  const words = String(activityName).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[\s_]+/);
  return words.map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join(' ');
}

export function purposesWithoutNotice({ graph, purposes = [], notices = [] }) {
  const hasNotice = (keys) => notices.some((notice) => keys.some((key) => sameKey(notice.purpose_key, key)));
  const rows = [];

  for (const gap of graph?.needs_design || []) {
    const keys = [gap.key, gap.consent_key].filter(Boolean);
    if (hasNotice(keys)) continue;
    const title = humanise(gap.key);
    const pii = gap.pii || gap.covers?.pii || [];
    rows.push({
      id: `gap:graph:${gap.key}`,
      source: 'graph',
      key: gap.key,
      matchKeys: keys,
      title,
      piiCount: pii.length,
      seedPurpose: {
        key: normalizePurposeKey(gap.key),
        title,
        pii,
        retention_text: gap.retention || '',
        activity: gap.covers?.purpose || ''
      }
    });
  }

  for (const purpose of purposes) {
    // A retired purpose needs no notice (2026-11-27: the catalogue sync retires
    // purposes whose activity left the analysis graph).
    // Nor does a legitimate use (S.7): it asks for no consent.
    if (purpose.status === 'retired' || purpose.lawful_basis === 'legitimate_use') continue;
    if (hasNotice([purpose.key])) continue;
    const sameAsGraph = rows.some((row) => row.matchKeys.some((key) => sameKey(key, purpose.key)));
    if (sameAsGraph) continue;
    rows.push({
      id: `gap:db:${purpose.key}`, source: 'db', key: purpose.key, matchKeys: [purpose.key],
      title: purpose.title || purpose.key, piiCount: (purpose.pii_types || []).length
    });
  }
  return rows;
}

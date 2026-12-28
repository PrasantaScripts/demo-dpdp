// Turns the /ui/vendors register into the rows the Vendor desk shows. Pure
// functions (no React). Values are read as the server sends them.

const ISO_DAY_GLOBAL = /\d{4}-\d{2}-\d{2}/g;
const VIA_PREFIX = /^via:\s*/i;
const VIA_SUFFIX = /\s*·\s*resolved from .*$/i;

/** The segmented views: the same buckets as the old filter chips. */
export function buildVendorViews(counts) {
  // As before: start on "Needs attention" when anything needs it, else "All".
  const startOnAttention = (counts?.attention || 0) > 0;
  return [
    { id: 'attention', label: 'Needs attention', filter: (row) => row.buckets.includes('attention'), default: startOnAttention },
    { id: 'missing', label: 'Missing', filter: (row) => row.buckets.includes('missing') },
    { id: 'in_progress', label: 'In progress', filter: (row) => row.buckets.includes('in_progress') },
    { id: 'expiring', label: 'Expiring', filter: (row) => row.buckets.includes('expiring') },
    { id: 'active', label: 'Active', filter: (row) => row.buckets.includes('active') },
    { id: 'all', label: 'All', default: !startOnAttention, searchLabel: 'Show all vendors' }
  ];
}

/**
 * The contract end date in the server's date line: "2026-01-01 → 2027-01-01"
 * or "expires 2026-08-15" give the last date; "signed 2026-02-01" and
 * "no contract dates" give none.
 */
export function contractExpiry(datesText) {
  const text = String(datesText ?? '');
  if (!text.includes('→') && !/expires/i.test(text)) return null;
  const days = text.match(ISO_DAY_GLOBAL);
  return days ? days[days.length - 1] : null;
}

/** "Via: A, B · resolved from … edges in the lineage graph." → ["A", "B"]. */
export function viaActivities(viaText) {
  const text = String(viaText ?? '').replace(VIA_PREFIX, '').replace(VIA_SUFFIX, '').trim();
  if (!text || /^no sharing activity/i.test(text)) return [];
  const names = [];
  for (const part of text.split(',')) {
    if (part.trim()) names.push(part.trim());
  }
  return names;
}

/** How many contract clauses are in place, failing and not evaluated yet. */
export function checklistSummary(checklist) {
  let inPlace = 0;
  let notEvaluated = 0;
  for (const item of checklist || []) {
    if (item.ok) inPlace += 1;
    else if (item.level === 'info') notEvaluated += 1;
  }
  return { inPlace, notEvaluated, total: (checklist || []).length };
}

/** "1 of 7 in place · 6 not evaluated" */
export function checklistLine({ inPlace, notEvaluated, total }) {
  const line = `${inPlace} of ${total} in place`;
  return notEvaluated > 0 ? `${line} · ${notEvaluated} not evaluated` : line;
}

/**
 * One row per vendor. The row key is the VND code, unless two vendors share
 * one (a record code and a positional fallback can collide): then the graph
 * reference keeps them apart, so selection and links stay unambiguous.
 */
export function toVendorRows(vendors) {
  const codeCounts = new Map();
  for (const vendor of vendors || []) codeCounts.set(vendor.id, (codeCounts.get(vendor.id) || 0) + 1);

  const rows = [];
  (vendors || []).forEach((vendor, index) => {
    const isDuplicateCode = codeCounts.get(vendor.id) > 1;
    const summary = checklistSummary(vendor.checklist);
    rows.push({
      key: isDuplicateCode ? `${vendor.id}~${vendor.analysis_ref || index}` : vendor.id,
      id: vendor.id,
      // 'analysis': a processor the lineage graph sees; 'manual': a vendor record added by hand (POST /vendors).
      source: vendor.source === 'manual' ? 'manual' : 'analysis',
      // The vendor record behind the row, for POST /vendors/:id/activate; null when no record covers it.
      recordId: vendor.record_id || null,
      name: vendor.name || '',
      category: vendor.category || '',
      application: vendor.app || '',
      country: vendor.country || '',
      crossBorder: vendor.cross_border === true,
      status: vendor.status || '',
      buckets: vendor.bucket || [],
      dates: vendor.dates || '',
      expiresOn: contractExpiry(vendor.dates),
      owner: vendor.owner || '',
      piiCount: (vendor.pii || []).filter((pii) => String(pii ?? '').trim() !== '').length,
      checklist: summary,
      activities: viaActivities(vendor.via),
      vendor
    });
  });
  return rows;
}

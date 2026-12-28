// Turns GET /consent/summary into the Consent vault page's figures and
// register rows (docs/SCREEN_SPECS.md §16). Pure functions, no React.
//
// Counting follows the vault's rule: one consent is one person-and-purpose
// pair, and a PII type counts that pair once for every purpose collecting it.

/** How many people a drill-down page asks for at once (the API allows up to 200). */
export const PEOPLE_PAGE_SIZE = 50;

/** Withdrawn as a share of every answer (accepted + withdrawn), or null when nobody answered. */
function withdrawalShare(accepted, withdrawn) {
  const answers = accepted + withdrawn;
  if (answers === 0) return null;
  return (withdrawn / answers) * 100;
}

/**
 * The figures across the top of the page.
 * @returns {{ active: number, withdrawn: number, withdrawalRate: number|null, purposes: number, piiTypes: number }}
 */
export function vaultFigures(summary) {
  const purposes = summary?.purposes || [];
  let withdrawn = 0;
  for (const purpose of purposes) withdrawn += Number(purpose.withdrawn || 0);
  const active = Number(summary?.total_consents || 0);

  return {
    active,
    withdrawn,
    withdrawalRate: withdrawalShare(active, withdrawn),
    purposes: purposes.length,
    piiTypes: (summary?.pii_cloud || []).length
  };
}

/** One register row per purpose, keyed by its purpose_key. */
export function toPurposeRows(summary) {
  const rows = [];
  for (const purpose of summary?.purposes || []) {
    const accepted = Number(purpose.count || 0);
    const withdrawn = Number(purpose.withdrawn || 0);
    rows.push({
      id: purpose.purpose_key,
      kind: 'purpose',
      title: purpose.title || purpose.purpose_key,
      purposeKey: purpose.purpose_key,
      accepted,
      withdrawn,
      withdrawalRate: withdrawalShare(accepted, withdrawn),
      piiTypes: purpose.pii_types || [],
      piiCount: (purpose.pii_types || []).length,
      retention: purpose.retention_text || ''
    });
  }
  return rows;
}

/**
 * One register row per PII type, keyed by its code. `collectedBy` is the
 * titles of the purposes whose data items include it, so a row reads
 * "Aadhaar number — collected by KYC verification".
 */
export function toPiiRows(summary) {
  const purposes = summary?.purposes || [];
  const rows = [];
  for (const pii of summary?.pii_cloud || []) {
    const collectedBy = [];
    for (const purpose of purposes) {
      if ((purpose.pii_types || []).includes(pii.pii_type)) collectedBy.push(purpose.title || purpose.purpose_key);
    }
    rows.push({
      id: pii.pii_type,
      kind: 'pii',
      piiType: pii.pii_type,
      category: pii.category || '',
      accepted: Number(pii.count || 0),
      collectedBy
    });
  }
  return rows;
}

/** Everybody behind a drill-down, across all its pages: accepted and withdrawn alike. */
export function drillTotal(drill) {
  if (!drill) return 0;
  const accepted = drill.kind === 'pii' ? drill.consents : drill.active;
  return Number(accepted || 0) + Number(drill.withdrawn || 0);
}

/** "51–62 of 62"; "0 of 0" for nobody. */
export function pageRangeText({ offset, shown, total }) {
  if (shown === 0) return `0 of ${total}`;
  return `${offset + 1}–${offset + shown} of ${total}`;
}

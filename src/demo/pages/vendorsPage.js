// GET /ui/vendors — the vendor register, one row per vendor of the selected
// application, with its contract standing worked out from the record.
import { db } from '../db.js';
import { CONTRACT_CLAUSES } from '../data/vendors.js';
import { PAGE_TEXT } from '../data/templates.js';
import { activitiesOf, applicationNameOf, calendarDaysUntil, isoDay, vendorsOf, countBy } from './shared.js';

// An active contract that ends within this many days is shown as expiring.
const EXPIRING_WITHIN_DAYS = 30;

/** The status word and the filter buckets of one vendor's contract. */
export function contractStanding(vendor) {
  if (vendor.contract_status === 'missing') return { status: 'missing', bucket: ['attention', 'missing'] };
  if (vendor.contract_status === 'in_progress') return { status: 'in progress', bucket: ['attention', 'in_progress'] };
  if (vendor.contract_status === 'expired') return { status: 'expiring', bucket: ['attention', 'expiring'] };
  if (vendor.expires_on && calendarDaysUntil(vendor.expires_on) <= EXPIRING_WITHIN_DAYS) {
    return { status: 'expiring', bucket: ['attention', 'expiring'] };
  }
  return { status: 'active', bucket: ['active'] };
}

function contractDates(vendor) {
  const signed = isoDay(vendor.signed_on);
  const expires = isoDay(vendor.expires_on);
  if (signed && expires) return `${signed} → ${expires}`;
  if (expires) return `expires ${expires}`;
  if (signed) return `signed ${signed}`;
  return 'no contract dates';
}

function checklistRows(vendor) {
  const rows = [];
  for (const clause of CONTRACT_CLAUSES) {
    rows.push({ ok: vendor.checklist[clause.key] === true, text: clause.text, ref: clause.ref });
  }
  return rows;
}

/** The activities (RoPA names) that send this vendor personal data. */
function sharingActivities(vendor) {
  if (vendor.source === 'manual') return vendor.activities;
  const names = [];
  for (const activity of activitiesOf(vendor.application_id)) {
    if (activity.vendors.includes(vendor.code)) names.push(activity.activity);
  }
  return names;
}

function viaLine(vendor) {
  const names = sharingActivities(vendor);
  const resolvedFrom = vendor.source === 'manual'
    ? 'resolved from the vendor record (added by hand).'
    : 'resolved from ExtDataProcessor edges in the lineage graph.';
  if (names.length === 0) return `Via: no sharing activity recorded · ${resolvedFrom}`;
  return `Via: ${names.join(', ')} · ${resolvedFrom}`;
}

function violationRefs(vendor) {
  const refs = [];
  for (const finding of db.findings) {
    if (finding.vendor === vendor.code) refs.push(finding.violation_ref);
  }
  return refs;
}

export function vendorRow(vendor) {
  const standing = contractStanding(vendor);
  const checklist = checklistRows(vendor);
  const inPlace = countBy(checklist, (row) => row.ok);
  let headline = vendor.headline;
  if (!headline) {
    headline = vendor.source === 'manual'
      ? 'Added by hand. The lineage graph does not show this vendor receiving personal data.'
      : `Contract covers every shared field in the lineage graph.`;
  }
  return {
    id: vendor.code,
    record_id: vendor.record_id,
    source: vendor.source,
    analysis_ref: vendor.analysis_ref,
    name: vendor.name,
    category: vendor.category,
    app: applicationNameOf(vendor.application_id),
    country: vendor.country,
    cross_border: vendor.cross_border === true,
    status: standing.status,
    dates: contractDates(vendor),
    bucket: standing.bucket,
    owner: vendor.owner,
    headline,
    warning: vendor.warning,
    risk_level: null,
    sensitivity: null,
    pii: [...vendor.pii],
    via: viaLine(vendor),
    checklist_line: `CONTRACT CHECKLIST · ${inPlace}/${checklist.length} CLAUSES IN PLACE`,
    checklist,
    uncovered_fields: [],
    dpa_action: '',
    violation_refs: violationRefs(vendor)
  };
}

export function vendorCounts(rows) {
  return {
    attention: countBy(rows, (row) => row.bucket.includes('attention')),
    missing: countBy(rows, (row) => row.status === 'missing'),
    in_progress: countBy(rows, (row) => row.status === 'in progress'),
    expiring: countBy(rows, (row) => row.status === 'expiring'),
    active: countBy(rows, (row) => row.status === 'active'),
    all: rows.length
  };
}

export function vendorRowsOf(applicationId) {
  return vendorsOf(applicationId).map(vendorRow);
}

export function buildVendorsPage(applicationId) {
  const vendors = vendorRowsOf(applicationId);
  return {
    crumb: PAGE_TEXT.vendorsCrumb,
    intro: PAGE_TEXT.vendorsIntro,
    has_analysis_run: true,
    counts: vendorCounts(vendors),
    vendors
  };
}

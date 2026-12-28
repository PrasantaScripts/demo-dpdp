// Third parties that receive personal data, with their contract status.
// Each vendor belongs to one application. Which activities send it data comes
// from data/ropa.js (activity.vendors); which violations involve it comes
// from data/findings.js (finding.vendor). Neither is repeated here.
//
//   source           'analysis' (seen in the lineage graph) | 'manual' (added by hand)
//   contract_status  'missing' | 'in_progress' | 'active' | 'expired'
//   signed_on / expires_on   days from today (negative = past), or null
//   checklist        the seven contract clauses (see CONTRACT_CLAUSES)
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

// The seven clauses of a processing contract, in the app's own wording
// (the same rows and references the real Vendor desk shows).
export const CONTRACT_CLAUSES = [
  { key: 'dpa_signed', text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
  { key: 'instructions', text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
  { key: 'breach_duty', text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
  { key: 'deletion', text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
  { key: 'safeguards', text: 'Security safeguards schedule', ref: 'S.8(5)' },
  { key: 'sub_proc', text: 'Sub-processor disclosure & approval', ref: 'Contract' },
  { key: 'xborder', text: 'Cross-border transfer assessment', ref: 'S.16' }
];

function allClauses(value) {
  const checklist = {};
  for (const clause of CONTRACT_CLAUSES) checklist[clause.key] = value;
  return checklist;
}

export const VENDORS = [
  // --- Store -------------------------------------------------------------
  {
    // Story 3: gets every sign-up (story 1) and every campaign, no contract at all.
    code: 'VND-001', record_id: 'vendor-sandesa', source: 'analysis', analysis_ref: 'proc-sandesa',
    application_id: APP_STORE, name: 'Sandesa Reach', category: 'CRM & campaigns',
    country: 'India', cross_border: false, contract_status: 'missing', signed_on: null, expires_on: null,
    owner: 'Growth marketing', pii: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'],
    checklist: allClauses(false),
    headline: 'No processing contract on file. Receives every new sign-up and every campaign audience.',
    warning: 'Receives personal data today with no signed contract. It is also tied to V-2026-014 (share before consent). Pause the feed or sign a Data Processing Agreement first.'
  },
  {
    code: 'VND-002', record_id: 'vendor-gatishil', source: 'analysis', analysis_ref: 'proc-gatishil',
    application_id: APP_STORE, name: 'Gatishil Couriers', category: 'Delivery & logistics',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -320, expires_on: 410,
    owner: 'Operations', pii: ['Name', 'ShippingAddress', 'PhoneNumber'],
    checklist: allClauses(true), headline: 'Contract in place. The nightly order export to this courier is not encrypted (INC-2026-002).', warning: null
  },
  {
    code: 'VND-003', record_id: 'vendor-tijori', source: 'analysis', analysis_ref: 'proc-tijori',
    application_id: APP_STORE, name: 'Tijori Payments', category: 'Payment gateway',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -400, expires_on: 330,
    owner: 'Finance', pii: ['Name', 'PaymentCardInfo'],
    checklist: allClauses(true), headline: '', warning: null
  },
  {
    code: 'VND-004', record_id: 'vendor-ganit', source: 'analysis', analysis_ref: 'proc-ganit',
    application_id: APP_STORE, name: 'Ganit Analytics', category: 'Product analytics',
    country: 'Singapore', cross_border: true, contract_status: 'in_progress', signed_on: -40, expires_on: 690,
    owner: 'Data platform', pii: ['BrowsingHistory', 'DeviceIdentifier'],
    checklist: { ...allClauses(true), sub_proc: false, xborder: false },
    headline: 'Agreement signed; the cross-border transfer assessment and the sub-processor list are still open.',
    warning: null
  },
  {
    code: 'VND-005', record_id: 'vendor-sahayak', source: 'analysis', analysis_ref: 'proc-sahayak',
    application_id: APP_STORE, name: 'Sahayak Helpdesk', category: 'Customer support software',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -344, expires_on: 21,
    owner: 'Customer experience', pii: ['Name', 'EmailAddress', 'SupportTickets'],
    checklist: allClauses(true), headline: 'Contract renewal is due this month.', warning: null
  },
  {
    // Added by hand: hosting does not show up as a data flow in the graph.
    code: 'VND-006', record_id: 'vendor-neelgagan', source: 'manual', analysis_ref: null,
    application_id: APP_STORE, name: 'Neelgagan Cloud', category: 'Cloud hosting',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -500, expires_on: 230,
    owner: 'Platform engineering', pii: ['Name', 'EmailAddress', 'ShippingAddress'],
    activities: ['CustomerAccountRegistration', 'OrderPlacementAndDelivery'],
    checklist: allClauses(true), headline: 'Hosts the shop database in Mumbai and Hyderabad.', warning: null
  },

  // --- Rewards -----------------------------------------------------------
  {
    code: 'VND-007', record_id: 'vendor-uphaar', source: 'analysis', analysis_ref: 'proc-uphaar',
    application_id: APP_REWARDS, name: 'Uphaar Gift Cards', category: 'Gift card fulfilment',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -200, expires_on: 530,
    owner: 'Loyalty team', pii: ['Name', 'PhoneNumber'],
    checklist: allClauses(true), headline: '', warning: null
  },
  {
    code: 'VND-008', record_id: 'vendor-pratibimb', source: 'analysis', analysis_ref: 'proc-pratibimb',
    application_id: APP_REWARDS, name: 'Pratibimb Surveys', category: 'Customer surveys',
    country: 'India', cross_border: false, contract_status: 'in_progress', signed_on: null, expires_on: null,
    owner: 'Loyalty team', pii: ['Name', 'EmailAddress', 'FeedbackComments'],
    checklist: { ...allClauses(false), instructions: true, safeguards: true, xborder: true },
    headline: 'Agreement drafted and with the vendor for signature.', warning: null
  },

  // --- Seller Hub --------------------------------------------------------
  {
    code: 'VND-009', record_id: 'vendor-pehchaan', source: 'analysis', analysis_ref: 'proc-pehchaan',
    application_id: APP_SELLER, name: 'Pehchaan Verify', category: 'Identity & KYC checks',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -260, expires_on: 470,
    owner: 'Seller operations', pii: ['Name', 'PANNumber', 'GSTIN'],
    checklist: allClauses(true), headline: '', warning: null
  },
  {
    code: 'VND-010', record_id: 'vendor-kosh', source: 'analysis', analysis_ref: 'proc-kosh',
    application_id: APP_SELLER, name: 'Kosh Payouts', category: 'Payout banking partner',
    country: 'India', cross_border: false, contract_status: 'active', signed_on: -380, expires_on: 350,
    owner: 'Finance', pii: ['Name', 'BankAccountNumber', 'IFSCCode'],
    checklist: allClauses(true), headline: '', warning: null
  }
];

export function vendorByCode(code) {
  return VENDORS.find((vendor) => vendor.code === code) || null;
}

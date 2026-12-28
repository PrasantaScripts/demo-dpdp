// What the latest analysis run found: each finding is one open violation on
// Monitor and one incident on Root cause (same finding, two views).
//
//   violation_id / violation_ref  shown on Monitor / stable id that links screens
//   incident_id / incident_ref    shown on Root cause / stable id for triage
//   clauses     as written in the app's clause library (fixtures/clauses.js)
//   activity_id the RoPA activity (data/ropa.js)
//   vendor      vendor code (data/vendors.js) when a third party is involved
//   detected    days ago
//   trace       the lineage path; `broken: true` marks the step where it fails
//   analysis    cause analysis; the row with `root: true` is the root cause
//   plan        the remediation plan (the fix)
//   triage      the DPO's triage; updated_days_ago is when it was last changed
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

export const FINDINGS = [
  // --- Store -------------------------------------------------------------
  {
    // Story 1: data leaves without consent.
    application_id: APP_STORE,
    violation_id: 'V-2026-041', violation_ref: 'V-7c1e2a', incident_id: 'INC-2026-041', incident_ref: 'INC-7c1e2a',
    severity: 'high', kind: 'Violation',
    title: 'Festive sale campaign sends customer data to Sandesa Reach without checking consent',
    clauses: ['S.6(1)', 'S.4(1)(a)'], activity_id: 'act-festive', vendor: 'VND-001', detected: 9,
    reported_by: 'Graph validation',
    finding: 'Every night the campaign job builds an audience from all customers who bought in the same category last year and uploads it to Sandesa Reach. No step looks up the marketing consent in the consent ledger, so customers who never agreed, or who withdrew, still receive festive sale messages.',
    pii: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'],
    principals: '≈ 18,400 customers in the last campaign audience',
    status_line: 'RCA complete · fix in progress',
    trace: [
      { name: 'Campaign scheduler (nightly)', kind: 'code' },
      { name: 'customers', kind: 'datastore', hit: true },
      { name: 'campaigns/buildAudience.js', kind: 'code', hit: true },
      { name: 'Consent check', kind: 'edge', broken: true, caption: 'No consent lookup before the audience is built' },
      { name: 'campaigns/uploadAudience.js', kind: 'code', hit: true },
      { name: 'Sandesa Reach', kind: 'processor' }
    ],
    lineages: [
      { id: 'L-0207', sinks: ['campaign_audiences'], trace: [
        { name: 'customers', kind: 'datastore', hit: true },
        { name: 'campaigns/buildAudience.js', kind: 'code', hit: true },
        { name: 'campaign_audiences', kind: 'datastore', hit: true }
      ] }
    ],
    code_paths: ['services/campaigns/buildAudience.js', 'services/campaigns/uploadAudience.js'],
    analysis: [
      { k: 'What', v: 'Phone numbers, emails and purchase history of customers without marketing consent reached Sandesa Reach.' },
      { k: 'Why 1', v: 'The audience builder selects customers by purchase category only.' },
      { k: 'Why 2', v: 'The builder was written before the consent ledger existed and was never connected to it.' },
      { k: 'Root', v: 'No consent check sits between the customers table and the upload to the vendor.', root: true }
    ],
    plan: [
      { action: 'Look up the "Festive offers" consent before a customer joins an audience', control: 'CTRL-001', owner: 'Growth engineering', status: 'in progress' },
      { action: 'Ask Sandesa Reach to delete numbers shared without consent and confirm in writing', control: 'CTRL-009', owner: 'DPO office', status: 'open' },
      { action: 'Publish a notice for "Festive offers"', control: 'CTRL-003', owner: 'DPO office', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Campaign paused until the consent check ships.', updated_days_ago: 7, by: 'user-aparna' }
  },
  {
    // Story 3: the same vendor has no contract.
    application_id: APP_STORE,
    violation_id: 'V-2026-042', violation_ref: 'V-91d4b0', incident_id: 'INC-2026-042', incident_ref: 'INC-91d4b0',
    severity: 'high', kind: 'Violation',
    title: 'Sandesa Reach receives personal data with no processing contract',
    clauses: ['S.8(2)'], activity_id: 'act-festive', vendor: 'VND-001', detected: 9,
    reported_by: 'Vendor agent',
    finding: 'Sandesa Reach processes customer names, phone numbers, emails and purchase history on our behalf, but no Data Processing Agreement or other contract is on file. S.8(2) allows a processor to be engaged only under a valid contract.',
    pii: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'],
    principals: '≈ 18,400 customers in the last campaign audience',
    status_line: 'Awaiting contract',
    trace: [
      { name: 'customers', kind: 'datastore', hit: true },
      { name: 'campaigns/uploadAudience.js', kind: 'code', hit: true },
      { name: 'Sandesa Reach', kind: 'processor', broken: true, caption: 'No contract on file for this processor' }
    ],
    lineages: [],
    code_paths: ['services/campaigns/uploadAudience.js'],
    analysis: [
      { k: 'What', v: 'A processor receives personal data without a contract.' },
      { k: 'Why 1', v: 'The marketing team signed up for Sandesa Reach with a card on its website.' },
      { k: 'Root', v: 'New tools can receive customer data without passing vendor onboarding.', root: true }
    ],
    plan: [
      { action: 'Sign a Data Processing Agreement with Sandesa Reach', control: 'CTRL-030', owner: 'Legal', status: 'open' },
      { action: 'Require vendor onboarding before any upload key is issued', control: 'CTRL-030', owner: 'Procurement', status: 'open' }
    ],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },
  {
    // Story 4: the published order delivery notice lacks the Board route.
    application_id: APP_STORE,
    violation_id: 'V-2026-038', violation_ref: 'V-3b8f61', incident_id: 'INC-2026-038', incident_ref: 'INC-3b8f61',
    severity: 'medium', kind: 'Rights gap',
    title: 'Order delivery notice does not explain how to complain to the Data Protection Board',
    clauses: ['S.5(1)(iii)'], activity_id: 'act-delivery', vendor: null, detected: 16,
    reported_by: 'Notice lint',
    finding: 'The published notice NTC-002 names the data, the purpose, withdrawal and the grievance contact, but it never mentions the Data Protection Board of India. S.5(1)(iii) requires every notice to explain how to complain to the Board.',
    pii: ['Name', 'ShippingAddress', 'PhoneNumber', 'PurchaseHistory'],
    principals: 'Every customer who places an order',
    status_line: 'Fix drafted',
    trace: [
      { name: 'Checkout page', kind: 'ui' },
      { name: 'Notice NTC-002 v1', kind: 'docs', broken: true, caption: 'No route to the Data Protection Board' },
      { name: 'POST /api/orders', kind: 'api' },
      { name: 'orders', kind: 'datastore' }
    ],
    lineages: [],
    code_paths: [],
    analysis: [
      { k: 'What', v: 'The notice lacks a required S.5(1)(iii) element.' },
      { k: 'Why 1', v: 'The Board sentence was removed when the notice was shortened for the checkout page.' },
      { k: 'Root', v: 'Edits to published notices were not re-checked before the next version.', root: true }
    ],
    plan: [
      { action: 'Restore the Data Protection Board sentence and publish version 2', control: 'CTRL-003', owner: 'DPO office', status: 'in progress' }
    ],
    triage: { status: 'acknowledged', note: 'Version 2 is drafted in Notice design.', updated_days_ago: 12, by: 'user-meera' }
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-036', violation_ref: 'V-c05e77', incident_id: 'INC-2026-036', incident_ref: 'INC-c05e77',
    severity: 'medium', kind: 'Violation',
    title: 'Browsing events go to Ganit Analytics in Singapore before the transfer assessment is done',
    clauses: ['S.16(1)', 'S.8(2)'], activity_id: 'act-recommendations', vendor: 'VND-004', detected: 23,
    reported_by: 'Graph validation',
    finding: 'Product views and device identifiers are streamed to Ganit Analytics, which processes them in Singapore. The contract is signed, but the cross-border transfer assessment has not been completed.',
    pii: ['BrowsingHistory', 'DeviceIdentifier'],
    principals: 'Signed-in customers who browse the shop',
    status_line: 'Assessment in progress',
    trace: [
      { name: 'Product page', kind: 'ui' },
      { name: 'POST /api/events', kind: 'api' },
      { name: 'clickstream_events', kind: 'datastore', hit: true },
      { name: 'Export to Singapore region', kind: 'edge', broken: true, caption: 'Transfer assessment not completed' },
      { name: 'Ganit Analytics', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/analytics/streamEvents.js'],
    analysis: [
      { k: 'What', v: 'Personal data leaves India before the transfer is assessed.' },
      { k: 'Root', v: 'The vendor switched its processing region after the contract was signed.', root: true }
    ],
    plan: [
      { action: 'Complete the cross-border transfer assessment for Ganit Analytics', control: 'CTRL-030', owner: 'Legal', status: 'in progress' }
    ],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-030', violation_ref: 'V-58a2d9', incident_id: 'INC-2026-030', incident_ref: 'INC-58a2d9',
    severity: 'medium', kind: 'Rights gap',
    title: 'Access reports do not list Ganit Analytics as a recipient',
    clauses: ['S.11(1)(b)'], activity_id: 'act-recommendations', vendor: 'VND-004', detected: 31,
    reported_by: 'DSAR desk',
    finding: 'The access summary sent to customers lists the courier and the payment gateway, but not the analytics vendor that receives their browsing history.',
    pii: ['BrowsingHistory', 'DeviceIdentifier'],
    principals: 'Customers who asked for access in the last quarter',
    status_line: 'Open',
    trace: [
      { name: 'DSAR access summary', kind: 'docs' },
      { name: 'Recipient resolver', kind: 'code', broken: true, caption: 'Analytics recipients are left out' },
      { name: 'Ganit Analytics', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/dsar/recipients.js'],
    analysis: [
      { k: 'What', v: 'Access reports miss one recipient.' },
      { k: 'Root', v: 'The resolver reads only vendors linked to orders, not to analytics events.', root: true }
    ],
    plan: [
      { action: 'Resolve recipients from every activity that holds the person\'s data', control: 'CTRL-024', owner: 'Platform engineering', status: 'open' }
    ],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-033', violation_ref: 'V-e4170c', incident_id: 'INC-2026-033', incident_ref: 'INC-e4170c',
    severity: 'low', kind: 'Violation',
    title: 'Closed support tickets are kept longer than 2 years',
    clauses: ['S.8(7)'], activity_id: 'act-support', vendor: 'VND-005', detected: 27,
    reported_by: 'Retention scan',
    finding: 'About 2,100 tickets closed more than 2 years ago still hold names, emails and phone numbers. The purpose record says tickets are kept for 2 years after they close.',
    pii: ['Name', 'EmailAddress', 'PhoneNumber', 'SupportTickets'],
    principals: '≈ 2,100 customers',
    status_line: 'Open',
    trace: [
      { name: 'support_tickets', kind: 'datastore', hit: true },
      { name: 'Retention job', kind: 'code', broken: true, caption: 'Job skips tickets in the archive folder' }
    ],
    lineages: [],
    code_paths: ['jobs/ticketRetention.js'],
    analysis: [
      { k: 'What', v: 'Tickets outlive their retention period.' },
      { k: 'Root', v: 'Archived tickets are stored in a separate folder the job does not read.', root: true }
    ],
    plan: [
      { action: 'Include archived tickets in the retention job', control: 'CTRL-015', owner: 'Customer experience', status: 'open' }
    ],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },

  // --- Rewards -----------------------------------------------------------
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-027', violation_ref: 'V-0aa3f5', incident_id: 'INC-2026-027', incident_ref: 'INC-0aa3f5',
    severity: 'medium', kind: 'Violation',
    title: 'Referral invites store friends\' phone numbers before they agree',
    clauses: ['S.6(1)'], activity_id: 'act-referrals', vendor: null, detected: 14,
    reported_by: 'Graph validation',
    finding: 'When a member invites a friend, the friend\'s phone number is saved and reminded twice, although the friend has never given consent.',
    pii: ['PhoneNumber', 'ReferralSource'],
    principals: '≈ 900 invited friends',
    status_line: 'Open',
    trace: [
      { name: 'Invite a friend', kind: 'ui' },
      { name: 'POST /api/referrals', kind: 'api' },
      { name: 'referrals', kind: 'datastore', broken: true, caption: 'Friend\'s number stored without consent' }
    ],
    lineages: [],
    code_paths: ['services/referrals/invite.js'],
    analysis: [
      { k: 'What', v: 'Data of non-members is stored and reused.' },
      { k: 'Root', v: 'Reminders reuse the stored number instead of a one-time invite link.', root: true }
    ],
    plan: [
      { action: 'Send one invite link and do not store the friend\'s number', control: 'CTRL-002', owner: 'Loyalty team', status: 'open' }
    ],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-025', violation_ref: 'V-6d2c18', incident_id: 'INC-2026-025', incident_ref: 'INC-6d2c18',
    severity: 'low', kind: 'Violation',
    title: 'Survey answers have no retention limit',
    clauses: ['S.8(7)'], activity_id: 'act-surveys', vendor: 'VND-008', detected: 19,
    reported_by: 'Retention scan',
    finding: 'Survey answers with names and emails are never deleted, though the purpose record keeps them for 1 year.',
    pii: ['Name', 'EmailAddress', 'FeedbackComments'],
    principals: '≈ 3,000 members',
    status_line: 'Open',
    trace: [
      { name: 'survey_answers', kind: 'datastore', broken: true, caption: 'No retention job reads this table' }
    ],
    lineages: [],
    code_paths: [],
    analysis: [{ k: 'Root', v: 'The table was added after the retention job was configured.', root: true }],
    plan: [{ action: 'Add survey answers to the retention job', control: 'CTRL-015', owner: 'Loyalty team', status: 'open' }],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },

  // --- Seller Hub --------------------------------------------------------
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-022', violation_ref: 'V-f2b9a4', incident_id: 'INC-2026-022', incident_ref: 'INC-f2b9a4',
    severity: 'high', kind: 'Violation',
    title: 'Every support agent can see sellers\' PAN and bank account numbers',
    clauses: ['S.8(5)'], activity_id: 'act-seller-kyc', vendor: null, detected: 11,
    reported_by: 'Graph validation',
    finding: 'The seller support screen shows full PAN and bank account numbers to all agents, though only the payouts team needs them.',
    pii: ['PANNumber', 'BankAccountNumber'],
    principals: '≈ 4,700 sellers',
    status_line: 'Open',
    trace: [
      { name: 'Seller support screen', kind: 'ui', broken: true, caption: 'Numbers not masked for support agents' },
      { name: 'GET /api/sellers/:id', kind: 'api' },
      { name: 'sellers', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: ['apps/seller-support/SellerProfile.jsx'],
    analysis: [{ k: 'Root', v: 'The seller API returns full numbers to every role.', root: true }],
    plan: [{ action: 'Mask PAN and bank numbers for every role except payouts', control: 'CTRL-001', owner: 'Seller operations', status: 'open' }],
    triage: { status: 'open', note: null, updated_days_ago: null, by: null }
  },
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-020', violation_ref: 'V-81c3e2', incident_id: 'INC-2026-020', incident_ref: 'INC-81c3e2',
    severity: 'medium', kind: 'Violation',
    title: 'KYC documents of rejected sellers are kept',
    clauses: ['S.8(7)'], activity_id: 'act-seller-kyc', vendor: 'VND-009', detected: 21,
    reported_by: 'Retention scan',
    finding: 'When a seller application is rejected, its PAN card and GST certificate stay in storage with no end date.',
    pii: ['Name', 'PANNumber', 'GSTIN'],
    principals: '≈ 640 rejected applicants',
    status_line: 'Open',
    trace: [
      { name: 'kyc_documents', kind: 'datastore', broken: true, caption: 'No deletion when an application is rejected' }
    ],
    lineages: [],
    code_paths: ['services/sellers/reject.js'],
    analysis: [{ k: 'Root', v: 'The reject flow updates the status but never deletes documents.', root: true }],
    plan: [{ action: 'Delete KYC documents 30 days after a rejection', control: 'CTRL-015', owner: 'Seller operations', status: 'open' }],
    triage: { status: 'resolved', note: 'Deletion job shipped and verified.', updated_days_ago: 3, by: 'user-revathi' }
  }
];

export function findingsOf(applicationId) {
  return FINDINGS.filter((finding) => finding.application_id === applicationId);
}

// Triage states that mean the issue is no longer open.
export const CLOSED_TRIAGE = ['resolved', 'dismissed'];

export function isOpenFinding(finding) {
  return !CLOSED_TRIAGE.includes(finding.triage.status);
}

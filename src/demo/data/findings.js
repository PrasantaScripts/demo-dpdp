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

const OPEN_TRIAGE = { status: 'open', note: null, updated_days_ago: null, by: null };

export const FINDINGS = [
  // --- Store -------------------------------------------------------------
  // The first five (V-2026-014 to 018) and the breach (INC-2026-003) come from
  // the earlier prototype. The two high ones lead the demo, so keep their ids
  // the lowest: Monitor sorts by severity, then by id.
  {
    // Story 1: data leaves before consent.
    application_id: APP_STORE,
    violation_id: 'V-2026-014', violation_ref: 'V-7f3a9c', incident_id: 'INC-2026-001', incident_ref: 'INC-7f3a9c',
    severity: 'high', kind: 'Violation',
    title: 'CRM enrolment happens before consent is recorded',
    clauses: ['S.6(1)', 'S.6(7)', 'S.8(2)'], activity_id: 'act-registration', vendor: 'VND-001', detected: 9,
    reported_by: 'Graph validation (consent-chain check)',
    finding: 'auth/service.js enrols the user in the CRM (Sandesa Reach) before any consent event exists in the ledger. S.6 requires consent prior to sharing personal data with a third party.',
    pii: ['EmailAddress', 'Name', 'PhoneNumber'],
    principals: '≈ 214 sign-ups in the last 7 weeks (pre-consent window)',
    status_line: 'RCA in progress',
    trace: [
      { name: 'signup form', kind: 'ui' },
      { name: 'POST /api/auth/register', kind: 'api' },
      { name: 'auth/service.js', kind: 'code', hit: true },
      { name: 'enrollInCrm()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
      { name: 'Sandesa Reach', kind: 'processor' }
    ],
    lineages: [
      { id: 'L-0207', sinks: ['customers'], trace: [
        { name: 'POST /api/auth/register', kind: 'api' },
        { name: 'auth/service.js', kind: 'code', hit: true },
        { name: 'customers', kind: 'datastore', hit: true }
      ] }
    ],
    code_paths: ['services/auth/service.js', 'services/crm/enrollInCrm.js'],
    analysis: [
      { k: 'What', v: 'New sign-ups are pushed to the CRM before any consent decision is recorded in the ledger.' },
      { k: 'Why 1', v: 'enrollInCrm() is called synchronously inside the registration handler, ahead of the consent screen.' },
      { k: 'Why 2', v: 'The CRM enrolment was added for a welcome-email campaign and reused the registration hook as the easiest entry point.' },
      { k: 'Why 3', v: 'No design-time gate requires a consent-ledger check before any third-party share is coded.' },
      { k: 'Root', v: 'Third-party data shares are not governed by a mandatory pre-merge control (consent-check lint + privacy review), so an S.6 violation could enter the codebase unnoticed.', root: true }
    ],
    plan: [
      { action: 'Move enrollInCrm() behind a consent-ledger check for the marketing purpose', control: 'CTRL-001', owner: 'Product Eng', status: 'in progress' },
      { action: 'Suppress and purge the ≈214 pre-consent CRM profiles; confirm deletion with the processor', control: 'CTRL-009', owner: 'DPO office', status: 'open' },
      { action: 'Add consent-check lint rule to CI for any ExtDataProcessor edge in the graph', control: 'CTRL-030', owner: 'Platform', status: 'open' },
      { action: 'Record the event and decision trail for potential DPBI reporting', control: 'CTRL-024', owner: 'DPO office', status: 'done' }
    ],
    triage: { status: 'acknowledged', note: 'Product Eng owns the fix; tracked in the privacy review.', updated_days_ago: 7, by: 'user-aparna' }
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-015', violation_ref: 'V-1b8e4d', incident_id: 'INC-2026-002', incident_ref: 'INC-1b8e4d',
    severity: 'high', kind: 'Violation',
    title: 'Order data leaves for an external processor without encryption',
    clauses: ['S.8(5)'], activity_id: 'act-delivery', vendor: 'VND-002', detected: 9,
    reported_by: 'Graph validation (safeguards check)',
    finding: 'The consent chain for OrderPlacementAndDelivery is valid, but the export path to the logistics processor (Gatishil Couriers) has no encryption step before transmission. Reasonable security safeguards under S.8(5) are not met on this edge.',
    pii: ['Name', 'ShippingAddress', 'PhoneNumber', 'PaymentCardInfo'],
    principals: 'All order records on the nightly export (≈ 1,280 principals)',
    status_line: 'Remediation open',
    trace: [
      { name: 'checkout API', kind: 'api' },
      { name: 'orders', kind: 'datastore', hit: true },
      { name: 'nightly export job', kind: 'code', hit: true },
      { name: 'SFTP transfer', kind: 'edge', broken: true, caption: 'No encryption step before transmission' },
      { name: 'Gatishil Couriers', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['jobs/exportOrders.js'],
    analysis: [
      { k: 'What', v: 'The nightly order export is transmitted to the logistics processor without file-level encryption.' },
      { k: 'Why 1', v: 'The export job predates the DPDP safeguards baseline and was never re-reviewed.' },
      { k: 'Why 2', v: 'Batch jobs are outside the API-gateway path where TLS and payload rules are enforced.' },
      { k: 'Root', v: 'The security-safeguards control is enforced on API edges only; batch/file edges in the lineage graph have no equivalent enforcement point.', root: true }
    ],
    plan: [
      { action: 'Enable PGP encryption on the export and rotate transfer credentials', control: 'CTRL-015', owner: 'Platform', status: 'in progress' },
      { action: 'Extend safeguard validation to every batch/file edge in the graph', control: 'CTRL-029', owner: 'Privacy Eng', status: 'open' },
      { action: 'Confirm processor-side handling and update the processing contract', control: 'CTRL-030', owner: 'Legal', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    // Matches Notice design: Festive offers has no notice; NTC-004 and NTC-005 are drafts.
    application_id: APP_STORE,
    violation_id: 'V-2026-016', violation_ref: 'V-a62f0b', incident_id: 'INC-2026-016', incident_ref: 'INC-a62f0b',
    severity: 'medium', kind: 'Violation',
    title: '3 processing activities have no published privacy notice',
    clauses: ['S.5(1)(i)'], activity_id: 'act-festive', vendor: null, detected: 10,
    reported_by: 'Graph validation (notice linkage)',
    finding: 'FestiveSaleCampaign is not linked to any Notice node in the graph, and the notices for ProductRecommendations and CustomerSupportDesk are still drafts. Each consent request must be preceded or accompanied by a notice.',
    pii: ['EmailAddress', 'Name', 'PhoneNumber', 'BrowsingHistory', 'DeviceIdentifier'],
    principals: 'Customers covered by the three activities',
    status_line: 'Notices in drafting',
    trace: [
      { name: 'Consent request', kind: 'ui' },
      { name: 'Published notice', kind: 'edge', broken: true, caption: 'No published notice linked to the activity' },
      { name: 'customers', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: [],
    analysis: [
      { k: 'What', v: 'Three activities collect personal data without a published notice.' },
      { k: 'Why 1', v: 'The activities went live before their notices were approved.' },
      { k: 'Root', v: 'A release can ship a new processing activity without a published notice linked to it.', root: true }
    ],
    plan: [
      { action: 'Write the Festive offers notice', control: 'CTRL-003', owner: 'DPO office', status: 'open' },
      { action: 'Approve and publish the recommendations and support notices', control: 'CTRL-003', owner: 'DPO office', status: 'in progress' },
      { action: 'Block releases that add an activity with no linked notice', control: 'CTRL-029', owner: 'Platform', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-017', violation_ref: 'V-d94c38', incident_id: 'INC-2026-017', incident_ref: 'INC-d94c38',
    severity: 'medium', kind: 'Violation',
    title: 'Possible purpose bundling in all 3 published notices',
    clauses: ['S.6(1)'], activity_id: 'act-delivery', vendor: null, detected: 11,
    reported_by: 'Notice lint',
    finding: 'The notice linter flags every published notice for possible purpose bundling: multiple distinct purposes are covered by a single consent action. S.6(1) requires consent to be specific to each purpose.',
    pii: [],
    principals: 'Every customer who accepts at sign-up or checkout',
    status_line: 'Under review',
    trace: [
      { name: 'Sign-up and checkout notices', kind: 'ui' },
      { name: 'Single consent action', kind: 'edge', broken: true, caption: 'One action may cover several purposes' },
      { name: 'Consent ledger', kind: 'datastore' }
    ],
    lineages: [],
    code_paths: [],
    analysis: [
      { k: 'What', v: 'One acceptance may stand for more than one purpose.' },
      { k: 'Why 1', v: 'Notices were written per page, not per purpose.' },
      { k: 'Root', v: 'Notice authoring has no rule that ties one consent action to one purpose.', root: true }
    ],
    plan: [
      { action: 'Review the three notices and split any bundled purpose', control: 'CTRL-002', owner: 'DPO office', status: 'in progress' },
      { action: 'Record a separate consent event for each purpose', control: 'CTRL-002', owner: 'Product Eng', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-018', violation_ref: 'V-52e7a1', incident_id: 'INC-2026-018', incident_ref: 'INC-52e7a1',
    severity: 'low', kind: 'Violation',
    title: 'Legal basis on 6 RoPA records is inferred, not confirmed',
    clauses: ['S.4(1)(a)'], activity_id: 'act-registration', vendor: null, detected: 12,
    reported_by: 'RoPA register check',
    finding: 'Every RoPA record carries a legal basis inferred by static analysis and marked for confirmation by the Data Fiduciary. Confirm or correct each record to close this out.',
    pii: [],
    principals: 'No direct effect on customers',
    status_line: 'Awaiting confirmation',
    trace: [
      { name: 'Lineage graph scan', kind: 'code' },
      { name: 'Legal basis confirmation', kind: 'edge', broken: true, caption: 'Inferred basis not confirmed by a person' },
      { name: 'RoPA register', kind: 'datastore' }
    ],
    lineages: [],
    code_paths: [],
    analysis: [
      { k: 'What', v: 'The register shows "Consent" for each activity, but nobody has confirmed it.' },
      { k: 'Root', v: 'The scan fills in the legal basis, and no review step follows it.', root: true }
    ],
    plan: [
      { action: 'Confirm or correct the legal basis on all 6 records', control: 'CTRL-008', owner: 'DPO office', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-019', violation_ref: 'V-c45f0e', incident_id: 'INC-2026-003', incident_ref: 'INC-c45f0e',
    severity: 'medium', kind: 'Breach',
    title: 'Promo audience CSV exposed in shared workspace',
    clauses: ['S.8(6)', 'S.8(5)'], activity_id: 'act-festive', vendor: null, detected: 21,
    reported_by: 'Employee report → DPO',
    finding: 'A campaign audience CSV was uploaded to a shared drive with link-sharing on. The link was accessible outside the marketing group for about 6 days.',
    pii: ['EmailAddress', 'Name'],
    principals: '1,904 principals on the promo list',
    status_line: 'Contained · DPBI notified',
    trace: [
      { name: 'campaign_audiences', kind: 'datastore', hit: true },
      { name: 'audience export', kind: 'code', hit: true },
      { name: 'CSV file', kind: 'edge', broken: true, caption: 'Export left the governed environment' },
      { name: 'shared drive (open link)', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/campaigns/exportAudience.js'],
    analysis: [
      { k: 'What', v: 'A campaign audience CSV was uploaded to a shared drive with link-sharing on; the link was accessible outside the marketing group for ~6 days.' },
      { k: 'Why 1', v: 'Self-serve exports are permitted for campaign ops and land wherever the operator chooses.' },
      { k: 'Why 2', v: 'No DLP rule covers personal-data patterns on the shared drive.' },
      { k: 'Root', v: 'Personal-data exports are unmanaged once they leave graph-tracked systems — there is no controlled egress path for marketing operations.', root: true }
    ],
    plan: [
      { action: 'Revoke the link; verify no external access in drive audit logs', control: 'CTRL-015', owner: 'SecOps', status: 'done' },
      { action: 'Notify DPBI within 72h and prepare principal notification (Rule 7)', control: 'CTRL-016', owner: 'DPO office', status: 'done' },
      { action: 'Deploy DLP rules for PII patterns on shared drives', control: 'CTRL-015', owner: 'SecOps', status: 'in progress' },
      { action: 'Replace CSV exports with an in-platform audience push (no file egress)', control: 'CTRL-029', owner: 'MarTech', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Link revoked. DLP rules are being rolled out.', updated_days_ago: 18, by: 'user-aparna' }
  },
  // The rest of Store follows from the vendor, notice and DSAR records.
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
    violation_id: 'V-2026-043', violation_ref: 'V-6ea915', incident_id: 'INC-2026-043', incident_ref: 'INC-6ea915',
    severity: 'medium', kind: 'Rights gap',
    title: 'Promotional messages continue after a customer opts out',
    clauses: ['S.6(7)', 'S.6(4)'], activity_id: 'act-festive', vendor: 'VND-001', detected: 13,
    reported_by: 'Customer grievance → DPO',
    finding: 'A withdrawal is saved in the consent ledger but never reaches Sandesa Reach, so the customer stays on its contact list and keeps receiving promotions. S.6(7) requires the fiduciary and its processors to stop within a reasonable time.',
    pii: ['Name', 'PhoneNumber', 'EmailAddress'],
    principals: '≈ 140 customers who opted out',
    status_line: 'Fix in progress',
    trace: [
      { name: 'Preference centre', kind: 'ui' },
      { name: 'Consent ledger', kind: 'datastore', hit: true },
      { name: 'Withdrawal event', kind: 'edge', broken: true, caption: 'Withdrawal not passed on to the vendor' },
      { name: 'Sandesa Reach', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/consent/withdraw.js'],
    analysis: [
      { k: 'What', v: 'Customers who withdrew consent still receive promotions.' },
      { k: 'Why 1', v: 'The vendor keeps its own contact list, which is only ever added to.' },
      { k: 'Root', v: 'Withdrawals update our ledger only; nothing tells processors to stop.', root: true }
    ],
    plan: [
      { action: 'Send every withdrawal to Sandesa Reach and record its acknowledgement', control: 'CTRL-006', owner: 'Platform', status: 'in progress' },
      { action: 'Remove customers who already opted out from the vendor list', control: 'CTRL-006', owner: 'MarTech', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_STORE,
    violation_id: 'V-2026-039', violation_ref: 'V-b07d64', incident_id: 'INC-2026-039', incident_ref: 'INC-b07d64',
    severity: 'low', kind: 'Rights gap',
    title: 'Erasure requests stall when order records must be kept',
    clauses: ['S.12(3)', 'S.8(7)'], activity_id: 'act-delivery', vendor: null, detected: 18,
    reported_by: 'DSAR desk',
    finding: 'When a customer asks for erasure, the whole request waits because order records are kept for 8 years. The profile and marketing data, which nothing requires us to keep, are not erased in the meantime.',
    pii: ['Name', 'EmailAddress', 'PhoneNumber', 'PurchaseHistory'],
    principals: 'Customers with past orders who ask for erasure',
    status_line: 'Open',
    trace: [
      { name: 'Erasure request', kind: 'ui' },
      { name: 'Erasure job', kind: 'code', broken: true, caption: 'Stops at the first record under retention' },
      { name: 'orders', kind: 'datastore' },
      { name: 'customers', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: ['services/dsar/erase.js'],
    analysis: [
      { k: 'What', v: 'Data that could be erased is held back with data that must be kept.' },
      { k: 'Root', v: 'The erasure job is all-or-nothing; it cannot erase one activity and keep another.', root: true }
    ],
    plan: [
      { action: 'Erase activity by activity and list what is kept, and why, in the reply', control: 'CTRL-025', owner: 'Platform', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },

  // --- Rewards -----------------------------------------------------------
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-023', violation_ref: 'V-3fd1b8', incident_id: 'INC-2026-023', incident_ref: 'INC-3fd1b8',
    severity: 'high', kind: 'Violation',
    title: 'Members are enrolled with the gift card partner before consent is recorded',
    clauses: ['S.6(1)', 'S.4(1)(a)'], activity_id: 'act-loyalty', vendor: 'VND-007', detected: 8,
    reported_by: 'Graph validation (consent-chain check)',
    finding: 'loyalty/join.js creates a wallet at Uphaar Gift Cards as soon as the join form is submitted, before the member answers the consent screen. Names and phone numbers leave even when the member then declines.',
    pii: ['Name', 'PhoneNumber'],
    principals: '≈ 1,150 members who joined in the last 60 days',
    status_line: 'RCA complete · fix in progress',
    trace: [
      { name: 'Join Rewards form', kind: 'ui' },
      { name: 'POST /api/loyalty/join', kind: 'api' },
      { name: 'loyalty/join.js', kind: 'code', hit: true },
      { name: 'createWallet()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
      { name: 'Uphaar Gift Cards', kind: 'processor' }
    ],
    lineages: [
      { id: 'L-0311', sinks: ['loyalty_accounts'], trace: [
        { name: 'POST /api/loyalty/join', kind: 'api' },
        { name: 'loyalty/join.js', kind: 'code', hit: true },
        { name: 'loyalty_accounts', kind: 'datastore', hit: true }
      ] }
    ],
    code_paths: ['services/loyalty/join.js', 'services/loyalty/createWallet.js'],
    analysis: [
      { k: 'What', v: 'Member details reach the gift card partner before any consent decision exists.' },
      { k: 'Why 1', v: 'createWallet() runs inside the join request, ahead of the consent screen.' },
      { k: 'Why 2', v: 'Wallets were created early so that the first redemption would feel instant.' },
      { k: 'Root', v: 'Calls to partners can be added to the join flow without a consent-ledger check.', root: true }
    ],
    plan: [
      { action: 'Create the wallet at first redemption, after a consent-ledger check', control: 'CTRL-001', owner: 'Loyalty team', status: 'in progress' },
      { action: 'Delete wallets of members who declined and get written confirmation from Uphaar', control: 'CTRL-009', owner: 'DPO office', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Wallet creation moves to first redemption in the next release.', updated_days_ago: 5, by: 'user-farhan' }
  },
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-024', violation_ref: 'V-9c70e5', incident_id: 'INC-2026-024', incident_ref: 'INC-9c70e5',
    severity: 'high', kind: 'Violation',
    title: 'Points lookup shows any member\'s name, phone number and purchases',
    clauses: ['S.8(5)'], activity_id: 'act-loyalty', vendor: null, detected: 8,
    reported_by: 'Graph validation (safeguards check)',
    finding: 'GET /api/points/:memberId returns the full record for any member id. It checks that the caller is signed in, but not that the record belongs to the caller.',
    pii: ['Name', 'PhoneNumber', 'PurchaseHistory'],
    principals: 'All members with a points balance (≈ 26,000)',
    status_line: 'Remediation open',
    trace: [
      { name: 'My points page', kind: 'ui' },
      { name: 'GET /api/points/:memberId', kind: 'api', broken: true, caption: 'No check that the record belongs to the caller' },
      { name: 'points/lookup.js', kind: 'code', hit: true },
      { name: 'points_ledger', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: ['services/points/lookup.js'],
    analysis: [
      { k: 'What', v: 'A signed-in member can read another member\'s record by changing the id.' },
      { k: 'Why 1', v: 'The endpoint was built for the support desk and later reused in the app.' },
      { k: 'Root', v: 'Endpoints that return personal data have no mandatory ownership check.', root: true }
    ],
    plan: [
      { action: 'Return only the signed-in member\'s own record', control: 'CTRL-015', owner: 'Loyalty team', status: 'in progress' },
      { action: 'Review access logs for lookups of other members\' records', control: 'CTRL-015', owner: 'SecOps', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-026', violation_ref: 'V-e81a47', incident_id: 'INC-2026-026', incident_ref: 'INC-e81a47',
    severity: 'medium', kind: 'Breach',
    title: 'Survey results sheet shared by an open link',
    clauses: ['S.8(6)', 'S.8(5)'], activity_id: 'act-surveys', vendor: null, detected: 17,
    reported_by: 'Employee report → DPO',
    finding: 'A sheet of survey answers with member names and emails was shared with a store partner through a link that anyone could open. It stayed open for 3 days.',
    pii: ['Name', 'EmailAddress', 'FeedbackComments'],
    principals: '620 members in the sheet',
    status_line: 'Contained · DPBI notified',
    trace: [
      { name: 'survey_answers', kind: 'datastore', hit: true },
      { name: 'Results export', kind: 'code', hit: true },
      { name: 'Shared sheet', kind: 'edge', broken: true, caption: 'Link open to anyone' },
      { name: 'Store partner', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/surveys/exportResults.js'],
    analysis: [
      { k: 'What', v: 'Identified survey answers were readable outside the company.' },
      { k: 'Why 1', v: 'The export includes names and emails by default, though the partner needed only totals.' },
      { k: 'Root', v: 'Exports with personal data have no approval step or link policy.', root: true }
    ],
    plan: [
      { action: 'Close the link and check the access log', control: 'CTRL-015', owner: 'SecOps', status: 'done' },
      { action: 'Inform the Board and the 620 members', control: 'CTRL-016', owner: 'DPO office', status: 'in progress' },
      { action: 'Remove names and emails from survey exports', control: 'CTRL-015', owner: 'Loyalty team', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Link closed. Member messages are being sent.', updated_days_ago: 14, by: 'user-aparna' }
  },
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
      { k: 'Why 1', v: 'The invite form treats the member\'s action as the friend\'s consent.' },
      { k: 'Root', v: 'Reminders reuse the stored number instead of a one-time invite link.', root: true }
    ],
    plan: [
      { action: 'Give members an invite link to share and do not store the friend\'s number', control: 'CTRL-002', owner: 'Loyalty team', status: 'open' },
      { action: 'Delete stored numbers of friends who never joined', control: 'CTRL-009', owner: 'DPO office', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-028', violation_ref: 'V-47b2dc', incident_id: 'INC-2026-028', incident_ref: 'INC-47b2dc',
    severity: 'medium', kind: 'Rights gap',
    title: 'Joining takes one tap, but leaving needs a call to support',
    clauses: ['S.6(6)', 'S.6(4)'], activity_id: 'act-loyalty', vendor: null, detected: 15,
    reported_by: 'Consent journey review',
    finding: 'Members join from the app in one step. A preference centre is published, but the launcher that opens it is switched off, so to withdraw they must call support in office hours. S.6(6) requires withdrawing consent to be as easy as giving it.',
    pii: ['Name', 'PhoneNumber', 'PurchaseHistory'],
    principals: 'Every Rewards member',
    status_line: 'Design in progress',
    trace: [
      { name: 'Rewards settings', kind: 'ui', broken: true, caption: 'No way to withdraw in the app' },
      { name: 'Support call', kind: 'edge' },
      { name: 'loyalty_accounts', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: ['apps/rewards/Settings.jsx'],
    analysis: [
      { k: 'What', v: 'Withdrawing consent is much harder than giving it.' },
      { k: 'Root', v: 'The join flow was designed and released without a matching way to leave.', root: true }
    ],
    plan: [
      { action: 'Switch on the launcher in Consent manager, under Branding, and publish', control: 'CTRL-005', owner: 'Loyalty team', status: 'in progress' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_REWARDS,
    violation_id: 'V-2026-029', violation_ref: 'V-b5306f', incident_id: 'INC-2026-029', incident_ref: 'INC-b5306f',
    severity: 'medium', kind: 'Violation',
    title: 'Pratibimb Surveys receives member data before its contract is signed',
    clauses: ['S.8(2)'], activity_id: 'act-surveys', vendor: 'VND-008', detected: 12,
    reported_by: 'Vendor agent',
    finding: 'Survey invitations already send member names and emails to Pratibimb Surveys, but the Data Processing Agreement is still with the vendor for signature.',
    pii: ['Name', 'EmailAddress', 'FeedbackComments'],
    principals: '≈ 3,000 members invited to surveys',
    status_line: 'Awaiting signature',
    trace: [
      { name: 'loyalty_accounts', kind: 'datastore', hit: true },
      { name: 'surveys/sendInvites.js', kind: 'code', hit: true },
      { name: 'Pratibimb Surveys', kind: 'processor', broken: true, caption: 'Contract not signed yet' }
    ],
    lineages: [],
    code_paths: ['services/surveys/sendInvites.js'],
    analysis: [
      { k: 'What', v: 'A processor handles member data without a signed contract.' },
      { k: 'Why 1', v: 'The survey launch date was fixed before legal review began.' },
      { k: 'Root', v: 'Vendor access is switched on by the project team, not by contract status.', root: true }
    ],
    plan: [
      { action: 'Pause invitations until the agreement is signed', control: 'CTRL-030', owner: 'Loyalty team', status: 'open' },
      { action: 'Close the open contract clauses with Pratibimb Surveys', control: 'CTRL-030', owner: 'Legal', status: 'in progress' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    // Matches Notice design: the referral programme is the one gap in Rewards.
    application_id: APP_REWARDS,
    violation_id: 'V-2026-031', violation_ref: 'V-28f9c3', incident_id: 'INC-2026-031', incident_ref: 'INC-28f9c3',
    severity: 'medium', kind: 'Violation',
    title: 'Referral programme runs without a privacy notice',
    clauses: ['S.5(1)(i)'], activity_id: 'act-referrals', vendor: null, detected: 14,
    reported_by: 'Graph validation (notice linkage)',
    finding: 'ReferralRewards collects names and phone numbers but is not linked to any notice. Members and invited friends are not told what is collected or why.',
    pii: ['Name', 'PhoneNumber', 'ReferralSource'],
    principals: 'Members who invite friends, and the friends they invite',
    status_line: 'Open',
    trace: [
      { name: 'Invite a friend', kind: 'ui' },
      { name: 'Privacy notice', kind: 'edge', broken: true, caption: 'No notice linked to this activity' },
      { name: 'referrals', kind: 'datastore', hit: true }
    ],
    lineages: [],
    code_paths: [],
    analysis: [
      { k: 'What', v: 'Personal data is collected with no notice.' },
      { k: 'Root', v: 'The programme launched as an experiment and skipped the notice step.', root: true }
    ],
    plan: [
      { action: 'Write and publish a notice for the referral programme', control: 'CTRL-003', owner: 'DPO office', status: 'open' }
    ],
    triage: OPEN_TRIAGE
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
      { name: 'survey_answers', kind: 'datastore', hit: true },
      { name: 'Retention job', kind: 'code', broken: true, caption: 'No retention job reads this table' }
    ],
    lineages: [],
    code_paths: ['jobs/retention.js'],
    analysis: [
      { k: 'What', v: 'Survey answers outlive their 1-year retention period.' },
      { k: 'Root', v: 'The table was added after the retention job was configured.', root: true }
    ],
    plan: [{ action: 'Add survey answers to the retention job', control: 'CTRL-015', owner: 'Loyalty team', status: 'open' }],
    triage: OPEN_TRIAGE
  },

  // --- Seller Hub --------------------------------------------------------
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-021', violation_ref: 'V-d3486b', incident_id: 'INC-2026-021', incident_ref: 'INC-d3486b',
    severity: 'high', kind: 'Violation',
    title: 'Weekly payout file leaves for the banking partner without encryption',
    clauses: ['S.8(5)'], activity_id: 'act-seller-payouts', vendor: 'VND-010', detected: 11,
    reported_by: 'Graph validation (safeguards check)',
    finding: 'The payout job writes seller names, bank account numbers and IFSC codes to a CSV and sends it to Kosh Payouts. The data is encrypted in our database, but the file itself is not.',
    pii: ['Name', 'BankAccountNumber', 'IFSCCode'],
    principals: '≈ 4,700 sellers paid every week',
    status_line: 'Remediation open',
    trace: [
      { name: 'payouts', kind: 'datastore', hit: true },
      { name: 'payouts/weeklyExport.js', kind: 'code', hit: true },
      { name: 'File transfer', kind: 'edge', broken: true, caption: 'No encryption step before transmission' },
      { name: 'Kosh Payouts', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/payouts/weeklyExport.js'],
    analysis: [
      { k: 'What', v: 'Bank details travel to the partner in a readable file.' },
      { k: 'Why 1', v: 'The file format was agreed for a pilot with a few sellers and never revisited.' },
      { k: 'Why 2', v: 'Security review covers APIs, not scheduled file transfers.' },
      { k: 'Root', v: 'File transfers to processors have no mandatory encryption control.', root: true }
    ],
    plan: [
      { action: 'Encrypt the payout file with the partner\'s public key', control: 'CTRL-015', owner: 'Platform', status: 'in progress' },
      { action: 'Ask Kosh Payouts to delete old unencrypted files and confirm', control: 'CTRL-030', owner: 'Finance', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Encrypted file format agreed with the partner; testing this week.', updated_days_ago: 6, by: 'user-revathi' }
  },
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
    code_paths: ['apps/seller-support/SellerProfile.jsx', 'services/sellers/getSeller.js'],
    analysis: [
      { k: 'What', v: 'Identity and bank numbers are visible to staff who do not need them.' },
      { k: 'Why 1', v: 'The support screen reuses the payouts team\'s seller profile.' },
      { k: 'Root', v: 'The seller API returns full numbers to every role.', root: true }
    ],
    plan: [
      { action: 'Mask PAN and bank numbers for every role except payouts', control: 'CTRL-015', owner: 'Seller operations', status: 'open' },
      { action: 'Log each time a full number is viewed', control: 'CTRL-015', owner: 'Platform', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-032', violation_ref: 'V-75ce09', incident_id: 'INC-2026-032', incident_ref: 'INC-75ce09',
    severity: 'medium', kind: 'Violation',
    title: 'KYC documents go for verification before the seller agrees',
    clauses: ['S.6(1)', 'S.4(1)(a)'], activity_id: 'act-seller-kyc', vendor: 'VND-009', detected: 13,
    reported_by: 'Graph validation (consent-chain check)',
    finding: 'The PAN card and GST certificate are sent to Pehchaan Verify as soon as they are uploaded. The seller sees the consent screen only on the next step.',
    pii: ['Name', 'PANNumber', 'GSTIN'],
    principals: '≈ 380 sellers who applied in the last 60 days',
    status_line: 'Fix in progress',
    trace: [
      { name: 'Document upload', kind: 'ui' },
      { name: 'POST /api/sellers/documents', kind: 'api' },
      { name: 'startVerification()', kind: 'code', broken: true, caption: 'Runs before the consent step' },
      { name: 'Pehchaan Verify', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/sellers/startVerification.js'],
    analysis: [
      { k: 'What', v: 'Identity documents are shared before consent is recorded.' },
      { k: 'Why 1', v: 'Verification was started early to shorten onboarding.' },
      { k: 'Root', v: 'The onboarding steps are not tied to the consent ledger.', root: true }
    ],
    plan: [
      { action: 'Start verification only after a consent event exists', control: 'CTRL-001', owner: 'Seller operations', status: 'in progress' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-034', violation_ref: 'V-1fa6d2', incident_id: 'INC-2026-034', incident_ref: 'INC-1fa6d2',
    severity: 'medium', kind: 'Breach',
    title: 'Payout statements emailed to the wrong sellers',
    clauses: ['S.8(6)', 'S.8(5)'], activity_id: 'act-seller-payouts', vendor: null, detected: 24,
    reported_by: 'Seller complaint → DPO',
    finding: 'A sorting error in the monthly mail job sent 86 sellers a statement that belonged to another seller, with that seller\'s name and bank account number.',
    pii: ['Name', 'BankAccountNumber', 'IFSCCode'],
    principals: '86 sellers whose statement went to someone else',
    status_line: 'Contained · DPBI notified',
    trace: [
      { name: 'payouts', kind: 'datastore', hit: true },
      { name: 'payouts/mailStatements.js', kind: 'code', broken: true, caption: 'Statement matched to the wrong recipient' },
      { name: 'Statement email', kind: 'edge' }
    ],
    lineages: [],
    code_paths: ['services/payouts/mailStatements.js'],
    analysis: [
      { k: 'What', v: 'Bank details of 86 sellers were disclosed to other sellers.' },
      { k: 'Why 1', v: 'Statements and recipients were matched by list position, not by seller id.' },
      { k: 'Root', v: 'Bulk mailings with personal data go out without a recipient check.', root: true }
    ],
    plan: [
      { action: 'Stop the mail job and match statements by seller id', control: 'CTRL-015', owner: 'Platform', status: 'done' },
      { action: 'Inform the Board and the 86 sellers', control: 'CTRL-016', owner: 'DPO office', status: 'done' },
      { action: 'Replace attachments with a link that needs sign-in', control: 'CTRL-015', owner: 'Seller operations', status: 'open' }
    ],
    triage: { status: 'acknowledged', note: 'Sellers informed. Statement links are planned.', updated_days_ago: 20, by: 'user-aparna' }
  },
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-035', violation_ref: 'V-c8205e', incident_id: 'INC-2026-035', incident_ref: 'INC-c8205e',
    severity: 'medium', kind: 'Rights gap',
    title: 'Corrected bank details do not reach the payout partner',
    clauses: ['S.12(2)', 'S.8(3)'], activity_id: 'act-seller-payouts', vendor: 'VND-010', detected: 16,
    reported_by: 'DSAR desk',
    finding: 'When a seller corrects a bank account number, only the Seller Hub profile changes. Kosh Payouts keeps the old number until someone updates it by hand.',
    pii: ['Name', 'BankAccountNumber', 'IFSCCode'],
    principals: '≈ 60 sellers who changed bank details this quarter',
    status_line: 'Open',
    trace: [
      { name: 'Seller profile', kind: 'ui' },
      { name: 'sellers', kind: 'datastore', hit: true },
      { name: 'Partner update', kind: 'edge', broken: true, caption: 'Correction not passed on to the partner' },
      { name: 'Kosh Payouts', kind: 'processor' }
    ],
    lineages: [],
    code_paths: ['services/sellers/updateBankDetails.js'],
    analysis: [
      { k: 'What', v: 'The partner pays from bank details the seller has already corrected.' },
      { k: 'Root', v: 'Corrections are saved in one system and not sent to the others that hold a copy.', root: true }
    ],
    plan: [
      { action: 'Send corrections to Kosh Payouts automatically', control: 'CTRL-010', owner: 'Platform', status: 'open' }
    ],
    triage: OPEN_TRIAGE
  },
  {
    application_id: APP_SELLER,
    violation_id: 'V-2026-037', violation_ref: 'V-90b17a', incident_id: 'INC-2026-037', incident_ref: 'INC-90b17a',
    severity: 'low', kind: 'Violation',
    title: 'PAN numbers are written to application logs',
    clauses: ['S.8(5)', 'S.8(7)'], activity_id: 'act-seller-kyc', vendor: null, detected: 19,
    reported_by: 'Graph validation (safeguards check)',
    finding: 'When a KYC check fails, the error log records the full request, including the seller\'s PAN. Logs are open to all engineers and have no deletion date.',
    pii: ['Name', 'PANNumber'],
    principals: '≈ 210 sellers with a failed check',
    status_line: 'Open',
    trace: [
      { name: 'KYC check', kind: 'code', hit: true },
      { name: 'Error logger', kind: 'code', broken: true, caption: 'Full request logged without masking' },
      { name: 'application_logs', kind: 'datastore' }
    ],
    lineages: [],
    code_paths: ['services/sellers/kycCheck.js'],
    analysis: [
      { k: 'What', v: 'PAN numbers are copied into a store that was never meant to hold them.' },
      { k: 'Root', v: 'The shared logger does not mask personal data.', root: true }
    ],
    plan: [
      { action: 'Mask personal data in the shared logger and delete the affected logs', control: 'CTRL-015', owner: 'Platform', status: 'open' }
    ],
    triage: OPEN_TRIAGE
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
    status_line: 'Fixed',
    trace: [
      { name: 'sellers/reject.js', kind: 'code', hit: true },
      { name: 'kyc_documents', kind: 'datastore', broken: true, caption: 'No deletion when an application is rejected' }
    ],
    lineages: [],
    code_paths: ['services/sellers/reject.js'],
    analysis: [
      { k: 'What', v: 'Documents of people who never became sellers were kept.' },
      { k: 'Root', v: 'The reject flow updated the status but never deleted documents.', root: true }
    ],
    plan: [{ action: 'Delete KYC documents 30 days after a rejection', control: 'CTRL-015', owner: 'Seller operations', status: 'done' }],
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

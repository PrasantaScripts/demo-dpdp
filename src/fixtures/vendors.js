// STATIC FIXTURE — swap to the API layer (src/api/vendors.api.js) when dynamic data lands.
// Values transcribed from /references screenshots (Vendor desk).
//
// Page contract of GET /api/v1/ui/vendors (server/src/controllers/ui/projections.js
// projectVendors). Fields added on 2026-11-28 (docs/api-additions.md):
//   source     'analysis': a processor the lineage graph sees, overlaid by its
//              vendor record when one is linked (analysis_ref);
//              'manual': a vendor record added by hand (POST /vendors) that the
//              graph does not see. Its checklist, status and bucket come from the
//              record. It has analysis_ref null, risk_level and sensitivity null,
//              and empty uncovered_fields and violation_refs.
//   record_id  the vendor record's Mongo id, for PATCH /vendors/:id and
//              POST /vendors/:id/activate ("Mark contract active"). null on an
//              analysis row that no vendor record covers yet.
//   has_analysis_run (top level)  false when only manual vendors exist. Before,
//              the page answered `data: null` (no_run); it still does when there
//              is neither an analysis run nor a vendor record.
// `counts` include manual vendors. `id` is unique across rows.

export const VENDORS = {
  crumb: 'Third-party recipients & processing contracts · S.8(2)',
  intro: 'Every third party the lineage graph sees receiving personal data, with its contract posture under S.8(2).',
  has_analysis_run: true,
  counts: { attention: 3, missing: 1, in_progress: 1, expiring: 1, active: 3, all: 6 },
  vendors: [
    {
      id: 'VND-001', record_id: null, source: 'analysis', name: 'Segment / Klaviyo', category: 'CRM & campaigns', app: 'apnaMarket',
      country: 'USA', cross_border: true, status: 'missing', dates: 'no contract dates',
      bucket: ['attention', 'missing'], owner: 'Marketing Ops',
      headline: 'no executed contract on file',
      warning: 'Receiving PII with NO contract in place — and tied to violation V-2026-014 (pre-consent share). Highest priority.',
      pii: ['EmailAddress', 'Name', 'PhoneNumber', 'Password'],
      via: 'Via: CustomerAccountRegistration, MarketingCommunications · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 0/7 CLAUSES IN PLACE',
      checklist: [
        { ok: false, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: false, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: false, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: false, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: false, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: false, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: false, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    },
    {
      id: 'VND-003', record_id: '674a1d000000000000000003', source: 'analysis', name: 'Facebook Pixel', category: 'Ad-tech', app: 'apnaMarket',
      country: 'USA / Ireland', cross_border: true, status: 'in progress', dates: 'no contract dates',
      bucket: ['attention', 'in_progress'], owner: 'Growth',
      headline: 'contract in negotiation',
      warning: 'Receives behavioural and device data through the order flow; DPA redlines with counsel.',
      pii: ['BehavioralData', 'DeviceIdentifier', 'IPAddress'],
      via: 'Via: OrderProcessingAndDelivery, DeviceAnalytics · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 3/7 CLAUSES IN PLACE',
      checklist: [
        { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: true, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: false, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: false, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: true, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: false, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: false, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    },
    {
      id: 'VND-005', record_id: '674a1d000000000000000005', source: 'analysis', name: 'Delhivery', category: 'Logistics', app: 'apnaMarket',
      country: 'India', cross_border: false, status: 'expiring', dates: 'expires 2026-08-15',
      bucket: ['attention', 'expiring'], owner: 'Operations',
      headline: 'contract expires in 22 days',
      warning: 'Active DPA lapses 2026-08-15; renewal not yet countersigned. Address & phone keep flowing daily.',
      pii: ['Name', 'PhoneNumber', 'PostalAddress'],
      via: 'Via: OrderProcessingAndDelivery · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 7/7 CLAUSES IN PLACE',
      checklist: [
        { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: true, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: true, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: true, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: true, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: true, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: true, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    },
    {
      id: 'VND-002', record_id: '674a1d000000000000000002', source: 'analysis', name: 'Razorpay', category: 'Payment gateway', app: 'apnaMarket',
      country: 'India', cross_border: false, status: 'active', dates: '2026-01-01 → 2027-01-01',
      bucket: ['active'], owner: 'Finance',
      headline: 'contract active',
      warning: null,
      pii: ['Name', 'PaymentCardInfo', 'PhoneNumber'],
      via: 'Via: OrderProcessingAndDelivery · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 7/7 CLAUSES IN PLACE',
      checklist: [
        { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: true, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: true, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: true, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: true, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: true, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: true, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    },
    {
      id: 'VND-004', record_id: '674a1d000000000000000004', source: 'analysis', name: 'Google Analytics', category: 'Analytics', app: 'apnaMarket',
      country: 'USA', cross_border: true, status: 'active', dates: '2026-02-10 → 2027-02-10',
      bucket: ['active'], owner: 'Platform Eng',
      headline: 'contract active',
      warning: null,
      pii: ['DeviceIdentifier', 'IPAddress', 'BehavioralData'],
      via: 'Via: DeviceAnalytics · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 6/7 CLAUSES IN PLACE',
      checklist: [
        { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: true, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: true, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: true, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: true, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: true, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: false, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    },
    {
      id: 'VND-006', record_id: '674a1d000000000000000006', source: 'manual', name: 'AWS SES', category: 'Email delivery', app: 'apnaMarket',
      country: 'India (ap-south-1)', cross_border: false, status: 'active', dates: '2026-03-01 → 2027-03-01',
      bucket: ['active'], owner: 'Platform Eng',
      headline: 'contract active',
      warning: null,
      pii: ['EmailAddress', 'Name'],
      via: 'Via: TransactionalOrderCommunication, MarketingCommunications · resolved from ExtDataProcessor edges in the lineage graph.',
      checklist_line: 'CONTRACT CHECKLIST · 7/7 CLAUSES IN PLACE',
      checklist: [
        { ok: true, text: 'Data Processing Agreement executed', ref: 'S.8(2)' },
        { ok: true, text: "Processing limited to fiduciary's instructions", ref: 'S.8(2)' },
        { ok: true, text: 'Breach notification duty to fiduciary', ref: 'S.8(6)' },
        { ok: true, text: 'Deletion / return on withdrawal or erasure', ref: 'S.6(7) · S.8(7)' },
        { ok: true, text: 'Security safeguards schedule', ref: 'S.8(5)' },
        { ok: true, text: 'Sub-processor disclosure & approval', ref: 'Contract' },
        { ok: true, text: 'Cross-border transfer assessment', ref: 'S.16' }
      ]
    }
  ]
};

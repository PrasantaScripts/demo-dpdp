// Analysis runs, the automated check register and the DPIA, per application.
//
// Story 5 ("things are improving") lives in `pastRuns`: one run a month, each
// with fewer open violations and a higher compliance score than the one
// before. The current run is not listed here: its figures are calculated from
// the open findings (data/findings.js), so Monitor, Root cause and Settings →
// Analysis runs always agree.
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

// The automated checks of the current run. Every open violation is one failed
// check; `review` checks could not be observed in the lineage graph; the rest
// pass. The compliance score is the share of checks that pass.
export const CHECK_REGISTER = {
  [APP_STORE]: { total: 40, review: 4 },
  [APP_REWARDS]: { total: 24, review: 2 },
  [APP_SELLER]: { total: 28, review: 3 }
};

// When the current run was activated (days ago).
export const CURRENT_RUN = {
  [APP_STORE]: { run_id: 'run-store-0612', label: 'store · weekly scan', days_ago: 2, warnings: 1 },
  [APP_REWARDS]: { run_id: 'run-rewards-0611', label: 'rewards · weekly scan', days_ago: 3, warnings: 0 },
  [APP_SELLER]: { run_id: 'run-seller-0610', label: 'seller-hub · weekly scan', days_ago: 4, warnings: 0 }
};

// Earlier runs, oldest first. `open_violations` and `compliance_score` are
// what each run reported at the time.
export const PAST_RUNS = {
  [APP_STORE]: [
    { run_id: 'run-store-0101', label: 'store · monthly scan', days_ago: 152, open_violations: 14, high: 5, compliance_score: 55 },
    { run_id: 'run-store-0202', label: 'store · monthly scan', days_ago: 122, open_violations: 12, high: 4, compliance_score: 60 },
    { run_id: 'run-store-0303', label: 'store · monthly scan', days_ago: 92, open_violations: 11, high: 4, compliance_score: 63 },
    { run_id: 'run-store-0404', label: 'store · monthly scan', days_ago: 62, open_violations: 9, high: 3, compliance_score: 68 },
    { run_id: 'run-store-0505', label: 'store · monthly scan', days_ago: 32, open_violations: 8, high: 3, compliance_score: 70 }
  ],
  [APP_REWARDS]: [
    { run_id: 'run-rewards-0301', label: 'rewards · monthly scan', days_ago: 63, open_violations: 4, high: 1, compliance_score: 75 },
    { run_id: 'run-rewards-0402', label: 'rewards · monthly scan', days_ago: 33, open_violations: 3, high: 0, compliance_score: 79 }
  ],
  [APP_SELLER]: [
    { run_id: 'run-seller-0301', label: 'seller-hub · monthly scan', days_ago: 64, open_violations: 4, high: 2, compliance_score: 75 },
    { run_id: 'run-seller-0402', label: 'seller-hub · monthly scan', days_ago: 34, open_violations: 3, high: 1, compliance_score: 79 }
  ]
};

// DPIA: processing areas → activities (activity ids from data/ropa.js).
// last_assessed is days ago.
export const DPIA_GROUPS = {
  [APP_STORE]: [
    {
      key: 'marketing', name: 'Marketing & personalisation', line: 'Campaigns and recommendations built from purchase history',
      activities: [
        {
          activity_id: 'act-festive', inherent: 'high', residual: 'high', last_assessed: 8,
          findings: ['Audience upload has no consent check', 'Vendor has no processing contract'],
          mitigations: ['campaign paused', 'consent gate in development']
        },
        {
          activity_id: 'act-recommendations', inherent: 'high', residual: 'medium', last_assessed: 20,
          findings: ['Data processed in Singapore before the transfer assessment'],
          mitigations: ['pseudonymised device ids', 'opt-out in preference centre']
        }
      ]
    },
    {
      key: 'orders', name: 'Orders & payments', line: 'Checkout, delivery and refunds',
      activities: [
        { activity_id: 'act-delivery', inherent: 'medium', residual: 'low', last_assessed: 45, findings: [], mitigations: ['address masking on labels', 'courier contract'] },
        { activity_id: 'act-payments', inherent: 'high', residual: 'low', last_assessed: 45, findings: [], mitigations: ['card data tokenised', 'PCI DSS certified gateway'] }
      ]
    },
    {
      key: 'accounts', name: 'Accounts & support', line: 'Sign-up, sign-in and the help desk',
      activities: [
        { activity_id: 'act-registration', inherent: 'medium', residual: 'low', last_assessed: 60, findings: [], mitigations: ['bcrypt password hashing', 'rate limiting'] },
        { activity_id: 'act-support', inherent: 'medium', residual: 'medium', last_assessed: 27, findings: ['Archived tickets outlive retention'], mitigations: ['role-based ticket access'] }
      ]
    }
  ],
  [APP_REWARDS]: [
    {
      key: 'loyalty', name: 'Loyalty & referrals', line: 'Points, gift cards and friend invites',
      activities: [
        { activity_id: 'act-loyalty', inherent: 'low', residual: 'low', last_assessed: 40, findings: [], mitigations: ['points ledger audit trail'] },
        { activity_id: 'act-referrals', inherent: 'medium', residual: 'medium', last_assessed: 14, findings: ['Friends\' numbers stored without consent'], mitigations: [] }
      ]
    }
  ],
  [APP_SELLER]: [
    {
      key: 'sellers', name: 'Seller onboarding & payouts', line: 'KYC checks and weekly payouts',
      activities: [
        { activity_id: 'act-seller-kyc', inherent: 'high', residual: 'medium', last_assessed: 11, findings: ['PAN and bank numbers visible to all support agents'], mitigations: ['KYC vendor contract', 'document deletion on rejection'] },
        { activity_id: 'act-seller-payouts', inherent: 'high', residual: 'low', last_assessed: 50, findings: [], mitigations: ['bank details encrypted at rest'] }
      ]
    }
  ]
};

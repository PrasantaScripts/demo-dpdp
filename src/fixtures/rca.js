// STATIC FIXTURE — swap to the API layer when dynamic data lands.
// Values transcribed from /references screenshots (Root cause).
//
// Page contract of GET /api/v1/ui/rca (server/src/controllers/ui/projections.js
// projectRca). Fields added on 2026-11-28 (docs/api-additions.md):
//   ref     the stable incident id (INC-<hash>) that survives re-runs. Use it,
//           not `id` (the run's display ref), for PUT /incidents/:ref/triage
//           and POST /incidents/bulk/triage (api/incidents.api.js).
//   triage  the DPO's triage of the incident:
//           { status: 'open' }  when nobody has triaged it, else
//           { status: 'open'|'acknowledged'|'resolved'|'dismissed', note: string|null,
//             updated_at: ISO date-time, updated_by_name: string }
// Only OrgAdmin, AppAdmin and DPO may triage (incidents.U); every viewer sees it.

export const RCA = {
  crumb: 'Breach & violation analysis on the lineage graph',
  incidents: [
    {
      id: 'INC-2026-001', ref: 'INC-7f3a9c21', title: 'Pre-consent CRM enrolment', severity: 'high', kind: 'Violation',
      triage: { status: 'acknowledged', note: 'Product Eng owns the fix; tracked in the privacy review.', updated_at: '2026-07-22T09:30:00.000Z', updated_by_name: 'Priya Sharma' },
      app: 'apnaMarket', status_line: 'RCA in progress', side_line: 'Violation · RCA in progress',
      detected: 'detected 2026-07-21 · reported by Graph validation (consent-chain check)',
      clauses: ['S.6(1)', 'S.6(7)', 'S.8(2)'],
      principals: '≈ 214 sign-ups since 02 Jun (pre-consent window)',
      pii: ['EmailAddress', 'Name', 'PhoneNumber', 'Password'],
      trace: [
        { name: 'signup form', kind: 'ui' },
        { name: 'POST /api/auth/register', kind: 'api' },
        { name: 'auth/service.js', kind: 'code', hit: true },
        { name: 'enrollInCrm()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
        { name: 'Segment / Klaviyo', kind: 'processor' }
      ],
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
      ]
    },
    {
      id: 'INC-2026-002', ref: 'INC-1b8e4d07', title: 'Unencrypted order export to logistics processor', severity: 'high', kind: 'Violation',
      triage: { status: 'open' },
      app: 'apnaMarket', status_line: 'Remediation open', side_line: 'Violation · Remediation open',
      detected: 'detected 2026-07-21 · reported by Graph validation (transport-security check)',
      clauses: ['S.8(5)'],
      principals: 'All principals with orders in the nightly window (≈ 1,287 order rows)',
      pii: ['PostalAddress', 'PhoneNumber', 'PaymentCardInfo'],
      trace: [
        { name: 'orders db', kind: 'datastore' },
        { name: 'export-job.js', kind: 'code', hit: true },
        { name: 'SFTP (plain)', kind: 'edge', broken: true, caption: 'Encryption gap on export edge' },
        { name: 'LogisticsPartner_Delhivery', kind: 'processor' }
      ],
      analysis: [
        { k: 'What', v: 'The nightly export ships order rows to the logistics processor over an unencrypted channel.' },
        { k: 'Why 1', v: 'The export job was built against the processor\'s legacy plain-FTP endpoint.' },
        { k: 'Why 2', v: 'The processor\'s TLS endpoint was never migrated to after onboarding.' },
        { k: 'Why 3', v: 'No transport-security check runs on data-export edges in CI.' },
        { k: 'Root', v: 'Export edges to processors are not covered by a mandatory transport-security control, so plain-text channels persist unnoticed.', root: true }
      ],
      plan: [
        { action: 'Switch export job to the processor\'s SFTP-over-TLS endpoint', control: 'CTRL-015', owner: 'Platform', status: 'in progress' },
        { action: 'Add transport-security check for every export edge in the lineage graph', control: 'CTRL-030', owner: 'Platform', status: 'open' },
        { action: 'Confirm processor-side purge of plain-channel logs', control: 'CTRL-009', owner: 'DPO office', status: 'open' }
      ]
    },
    {
      id: 'INC-2026-003', ref: 'INC-c45f0e92', title: 'Promo audience CSV exposed in shared workspace', severity: 'medium', kind: 'Breach',
      triage: { status: 'open' },
      app: 'apnaMarket', status_line: 'Contained · DPBI notified', side_line: 'Breach · Contained · DPBI notified',
      detected: 'detected 2026-07-12 · reported by an employee (workspace audit)',
      clauses: ['S.8(5)', 'S.8(6)'],
      principals: '412 principals in the promo audience list',
      pii: ['EmailAddress', 'Name', 'PhoneNumber'],
      trace: [
        { name: 'promo audience query', kind: 'db' },
        { name: 'audience.csv', kind: 'file', broken: true, caption: 'Exported outside governed stores' },
        { name: 'shared workspace', kind: 'saas' }
      ],
      analysis: [
        { k: 'What', v: 'A marketing audience CSV was uploaded to a broadly-shared workspace folder.' },
        { k: 'Why 1', v: 'The campaign tool required a CSV upload and the analyst exported directly from the database.' },
        { k: 'Why 2', v: 'The shared folder defaulted to org-wide visibility.' },
        { k: 'Why 3', v: 'No DLP rule watches for PII-bearing files in workspace folders.' },
        { k: 'Root', v: 'Ad-hoc PII exports are not governed — no export gate, no DLP coverage on collaboration tools.', root: true }
      ],
      plan: [
        { action: 'Delete the CSV and expire all shared links; verify access log', control: 'CTRL-015', owner: 'DPO office', status: 'done' },
        { action: 'Notify DPBI and the 412 affected principals per S.8(6)', control: 'CTRL-016', owner: 'DPO office', status: 'done' },
        { action: 'Enable DLP scanning for PII patterns in workspace folders', control: 'CTRL-030', owner: 'Platform', status: 'in progress' }
      ]
    }
  ]
};

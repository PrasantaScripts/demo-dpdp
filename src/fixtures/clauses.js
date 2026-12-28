// STATIC FIXTURE — swap to the API layer when dynamic data lands.
// Values transcribed from /references screenshots (Clause ↔ Control register).

// Control library referenced by the clause register (drawer detail cards).
export const CONTROLS = {
  'CTRL-001': { name: 'Consent-ledger gate on processing', type: 'Technical', desc: 'Every processing path mapped to a consent purpose checks the hash-chained consent ledger before executing.', evidence: 'Evidence: ledger reads; CI route lint · ISO A.5.34 · Owner: Platform Eng' },
  'CTRL-002': { name: 'Purpose-scoped consent records', type: 'Technical', desc: 'Consent events are recorded per purpose with affirmative action only — no bundled or pre-ticked capture.', evidence: 'Evidence: consent SDK config; screen lint · ISO A.5.34 · Owner: Platform Eng' },
  'CTRL-003': { name: 'Notice designer & publisher', type: 'Process', desc: 'Notices authored against RoPA records with S.5(1) element checks and language variants before publish.', evidence: 'Evidence: notice lint verdicts; publish log · Owner: DPO office' },
  'CTRL-004': { name: 'Legacy-consent renotice job', type: 'Process', desc: 'Principals consented before the Act receive the current notice on next session.', evidence: 'Evidence: renotice queue; delivery log · Owner: DPO office' },
  'CTRL-005': { name: 'Withdrawal parity UX', type: 'Technical', desc: 'Withdrawal is available in every surface where consent can be given, with equal effort.', evidence: 'Evidence: preference center audit · Owner: Product Eng' },
  'CTRL-006': { name: 'Cease-processing propagation', type: 'Technical', desc: 'Withdrawal event fans out cease-processing directives to all systems/processors mapped to the purpose in the lineage graph.', evidence: 'Evidence: directive logs; processor acknowledgements · ISO A.5.14 · Owner: Platform Eng' },
  'CTRL-008': { name: 'Legitimate-use registry', type: 'Process', desc: 'Each non-consent lawful ground is registered with its S.7 category and reviewed quarterly.', evidence: 'Evidence: registry entries; review minutes · Owner: DPO office' },
  'CTRL-009': { name: 'Pre-consent data purge', type: 'Process', desc: 'Personal data captured before a valid consent event is suppressed and purged with processor confirmation.', evidence: 'Evidence: purge tickets; processor confirmations · Owner: DPO office' },
  'CTRL-010': { name: 'Self-serve correction flows', type: 'Technical', desc: 'Profile fields are correctable in-app; corrections propagate to downstream stores.', evidence: 'Evidence: change log · Owner: Product Eng' },
  'CTRL-015': { name: 'Retention & erasure scheduler', type: 'Technical', desc: 'Per-activity retention clocks trigger erasure unless a statutory exception is registered.', evidence: 'Evidence: scheduler runs; erasure receipts · ISO A.8.10 · Owner: Platform Eng' },
  'CTRL-016': { name: 'Grievance workflow & SLA', type: 'Process', desc: 'Grievances are tracked to closure inside the published response window.', evidence: 'Evidence: desk tickets; SLA report · Owner: DPO office' },
  'CTRL-021': { name: 'DPO contact surface', type: 'Process', desc: 'Every consent request names the DPO / authorised contact.', evidence: 'Evidence: screen templates · Owner: DPO office' },
  'CTRL-024': { name: 'DSAR access reporting', type: 'Technical', desc: 'Access requests resolve data, activities and recipients from the lineage graph into a machine-readable summary.', evidence: 'Evidence: DSAR bundles; graph snapshots · Owner: Platform Eng' },
  'CTRL-025': { name: 'Correction & erasure desk', type: 'Process', desc: 'Correction/erasure requests run the assisted workflow with retention-exception checks.', evidence: 'Evidence: desk tickets · Owner: DPO office' },
  'CTRL-026': { name: 'Nominee registration', type: 'Technical', desc: 'Principals can nominate a person to exercise rights on death or incapacity.', evidence: 'Evidence: nominee records · Owner: Product Eng' },
  'CTRL-027': { name: 'Territorial-scope assessment', type: 'Process', desc: 'Offerings to principals in India are catalogued for Act applicability.', evidence: 'Evidence: assessment memo · Owner: Legal' },
  'CTRL-028': { name: 'Scope-exclusion register', type: 'Process', desc: 'Personal/domestic and publicly-available data exclusions are documented per source.', evidence: 'Evidence: register entries · Owner: Legal' },
  'CTRL-029': { name: 'Lineage graph (code/API/DB scan)', type: 'Technical', desc: 'Static analysis keeps a live node/edge graph of personal-data flows across code, APIs, datastores and docs.', evidence: 'Evidence: 132 nodes / 357 edges; scan log · Owner: Platform Eng' },
  'CTRL-030': { name: 'Recipient disclosure resolver', type: 'Technical', desc: 'Third-party recipients are resolved from ExtDataProcessor edges for DSAR and RoPA disclosure.', evidence: 'Evidence: recipient snapshots · Owner: Platform Eng' },
  'CTRL-037': { name: 'Principal-duty advisories', type: 'Process', desc: 'Request flows advise principals of duties (accuracy, no impersonation) before submission.', evidence: 'Evidence: flow copy; audit log · Owner: DPO office' }
};

const F = 'Fiduciary';
const P = 'Principal';
const I = 'Institutional';

export const CLAUSES = {
  crumb: 'DPDP Act 2023 + Rules mapped to the control library',
  chapters: [
    {
      key: 'I', title: 'Chapter I — Preliminary', mapped: '3/6', pct: 50,
      rows: [
        { clause: '1(1)', req: 'Short title & commencement', desc: 'Short title: Digital Personal Data Protection Act, 2023.', ob: I, controls: [] },
        { clause: '1(2)', req: 'Short title & commencement', desc: 'Provisions commence on dates notified by Central Government (may differ per provision).', ob: I, controls: [] },
        { clause: '2', req: 'Definitions', desc: 'Key definitions: Data Principal, Data Fiduciary, Data Processor, personal data, processing, consent manager, e…', ob: I, controls: [] },
        { clause: '3(a)', req: 'Application of the Act', desc: 'Applies to digital personal data processed within India (collected digitally or digitised).', ob: F, controls: ['CTRL-029'] },
        { clause: '3(b)', req: 'Application of the Act', desc: 'Applies to processing outside India if in connection with offering goods/services to Data Principals in India.', ob: F, controls: ['CTRL-027', 'CTRL-029'] },
        { clause: '3(c)', req: 'Application of the Act', desc: 'Does not apply to personal/domestic use or data made publicly available by the principal or under law.', ob: F, controls: ['CTRL-028'] }
      ]
    },
    {
      key: 'II', title: 'Chapter II — Obligations of Data Fiduciary', mapped: '44/45', pct: 98,
      rows: [
        { clause: '4(1)(a)', req: 'Grounds for processing', desc: "Personal data may be processed only for a lawful purpose with the Data Principal's consent.", ob: F, controls: ['CTRL-001', 'CTRL-002'] },
        { clause: '4(1)(b)', req: 'Grounds for processing', desc: '…or for certain legitimate uses listed in S.7.', ob: F, controls: ['CTRL-008'] },
        { clause: '4(2)', req: 'Grounds for processing', desc: "'Lawful purpose' = any purpose not expressly forbidden by law.", ob: F, controls: ['CTRL-008'] },
        { clause: '5(1)(i)', req: 'Notice', desc: 'Consent request must be accompanied/preceded by notice describing the personal data and purpose of processing.', ob: F, controls: ['CTRL-003', 'CTRL-004'] },
        { clause: '5(1)(ii)', req: 'Notice', desc: 'Notice must describe how to exercise consent withdrawal (S.6(4)) and grievance rights (S.13).', ob: F, controls: ['CTRL-003', 'CTRL-005'] },
        { clause: '5(1)(iii)', req: 'Notice', desc: 'Notice must describe how to complain to the Data Protection Board of India.', ob: F, controls: ['CTRL-003'] },
        { clause: '5(2)', req: 'Notice', desc: 'Where consent was given before the Act, give notice as soon as reasonably practicable; processing may continue…', ob: F, controls: ['CTRL-003', 'CTRL-004'] },
        { clause: '5(3)', req: 'Notice', desc: 'Principal gets option to access notice in English or any of the 22 languages in the Eighth Schedule.', ob: F, controls: ['CTRL-003'] },
        { clause: '6(1)', req: 'Consent', desc: 'Consent must be free, specific, informed, unconditional, unambiguous, via clear affirmative action, limited to…', ob: F, controls: ['CTRL-001', 'CTRL-002'] },
        { clause: '6(2)', req: 'Consent', desc: 'Consent request in clear, plain language, with contact of DPO/authorised person.', ob: F, controls: ['CTRL-003', 'CTRL-021'] },
        { clause: '6(3)', req: 'Consent', desc: 'Consent infringing the Act/other law is invalid to the extent of infringement.', ob: F, controls: ['CTRL-002'] },
        { clause: '6(4)', req: 'Consent', desc: 'Principal may withdraw consent at any time.', ob: F, controls: ['CTRL-005', 'CTRL-006'] },
        { clause: '6(5)', req: 'Consent', desc: 'Consequences of withdrawal borne by principal; lawfulness of prior processing unaffected.', ob: F, controls: ['CTRL-006'] },
        { clause: '6(6)', req: 'Consent', desc: 'Ease of withdrawal must be comparable to ease of giving consent (parity).', ob: F, controls: ['CTRL-005'] },
        { clause: '6(7)', req: 'Consent', desc: 'On withdrawal, fiduciary (and its processors) must cease processing within a reasonable time unless otherwise…', ob: F, controls: ['CTRL-006'] },
        { clause: '6(8)', req: 'Consent', desc: 'Principal may give/manage/review/withdraw consent through a Consent Manager.', ob: F, controls: ['CTRL-002'] },
        { clause: '6(9)', req: 'Consent', desc: 'Consent Manager is accountable to the principal and acts on their behalf.', ob: I, controls: ['CTRL-002'] },
        { clause: '6(10)', req: 'Consent', desc: 'Consent Manager must be registered with the Board per prescribed conditions.', ob: I, controls: ['CTRL-002'] },
        { clause: '7(a)', req: 'Legitimate uses (no consent needed)', desc: 'Voluntary provision: principal voluntarily provided data for a specified purpose and has not indicated non-con…', ob: F, controls: ['CTRL-008'] },
        { clause: '7(b)', req: 'Legitimate uses (no consent needed)', desc: 'State: provision of subsidy, benefit, service, certificate, licence or permit (incl. prior-consented or state-…', ob: F, controls: ['CTRL-008'] },
        { clause: '7(c)', req: 'Legitimate uses (no consent needed)', desc: 'State: performance of any function under law, or in the interest of sovereignty/integrity/security of the Stat…', ob: F, controls: ['CTRL-008'] },
        { clause: '7(d)', req: 'Legitimate uses (no consent needed)', desc: 'Fulfilling any obligation under law to disclose information to the State or its instrumentalities.', ob: F, controls: ['CTRL-008'] },
        { clause: '7(e)', req: 'Legitimate uses (no consent needed)', desc: 'Compliance with any judgment, decree or order under Indian law, or contractual/civil claims under foreign law.', ob: F, controls: ['CTRL-008'] },
        { clause: '7(f)', req: 'Legitimate uses (no consent needed)', desc: 'Medical emergency: threat to life or immediate threat to health of the principal or another individual.', ob: F, controls: ['CTRL-008'] },
        { clause: '7(g)', req: 'Legitimate uses (no consent needed)', desc: 'Epidemic, outbreak or other threat to public health.', ob: F, controls: ['CTRL-008'] },
        { clause: '7(h)', req: 'Legitimate uses (no consent needed)', desc: 'Disaster or breakdown of public order — safety and assistance measures.', ob: F, controls: ['CTRL-008'] },
        { clause: '7(i)', req: 'Legitimate uses (no consent needed)', desc: 'Employment purposes and safeguarding employer from loss/liability per prescribed rules.', ob: F, controls: [] },
        { clause: '8(1)', req: 'General obligations', desc: 'Fiduciary is responsible for complying with the Act for processing by it or on its behalf, irrespective of principal agreements.', ob: F, controls: ['CTRL-001'] },
        { clause: '8(2)', req: 'Processors under contract', desc: 'Engage a Data Processor only under a valid contract to process on its behalf.', ob: F, controls: ['CTRL-030'] },
        { clause: '8(3)', req: 'Accuracy', desc: 'Ensure completeness, accuracy and consistency where data is used for decisions affecting the principal or shared.', ob: F, controls: ['CTRL-010'] },
        { clause: '8(4)', req: 'Technical & organisational measures', desc: 'Implement appropriate technical and organisational measures to ensure effective observance of the Act.', ob: F, controls: ['CTRL-001'] },
        { clause: '8(5)', req: 'Security safeguards', desc: 'Protect personal data in its possession or under its control (incl. processors) with reasonable security safeguards.', ob: F, controls: ['CTRL-015'] },
        { clause: '8(6)', req: 'Breach intimation', desc: 'On breach, intimate the Board and each affected principal in prescribed form and manner.', ob: F, controls: ['CTRL-016'] },
        { clause: '8(7)', req: 'Erasure on purpose exhaustion', desc: 'Erase personal data (and cause processors to erase) when consent is withdrawn or purpose is no longer served, unless law requires retention.', ob: F, controls: ['CTRL-015'] },
        { clause: '8(8)', req: 'Grievance mechanism', desc: 'Publish contact of DPO (or answerable person) and maintain an effective grievance-redressal mechanism.', ob: F, controls: ['CTRL-016', 'CTRL-021'] },
        { clause: '8(9)', req: 'DPO contact publication', desc: 'Publish business contact of the DPO or person able to answer on processing.', ob: F, controls: ['CTRL-021'] },
        { clause: '8(10)', req: 'Erasure timelines', desc: 'Retention limits and erasure timelines per prescribed rules for classes of fiduciaries.', ob: F, controls: ['CTRL-015'] },
        { clause: '9(1)', req: "Children's data", desc: 'Obtain verifiable parental/guardian consent before processing a child\'s data.', ob: F, controls: ['CTRL-002'] },
        { clause: '9(2)', req: "Children's data", desc: 'No processing likely to cause detrimental effect on the well-being of a child.', ob: F, controls: ['CTRL-002'] },
        { clause: '9(3)', req: "Children's data", desc: 'No tracking, behavioural monitoring or targeted advertising directed at children.', ob: F, controls: ['CTRL-002'] },
        { clause: '10(1)', req: 'Significant Data Fiduciary', desc: 'Central Government may notify SDFs based on volume/sensitivity and other risk factors.', ob: I, controls: ['CTRL-029'] },
        { clause: '10(2)(a)', req: 'SDF obligations', desc: 'Appoint a Data Protection Officer based in India, answerable to the board.', ob: F, controls: ['CTRL-021'] },
        { clause: '10(2)(b)', req: 'SDF obligations', desc: 'Appoint an independent data auditor to evaluate compliance.', ob: F, controls: ['CTRL-016'] },
        { clause: '10(2)(c)', req: 'SDF obligations', desc: 'Undertake periodic DPIA and audit; other prescribed measures.', ob: F, controls: ['CTRL-029'] }
      ]
    },
    {
      key: 'III', title: 'Chapter III — Rights & Duties of Data Principal', mapped: '16/16', pct: 100,
      rows: [
        { clause: '11(1)(a)', req: 'Right to access', desc: 'On request, provide summary of personal data being processed and the processing activities.', ob: F, controls: ['CTRL-024', 'CTRL-029'] },
        { clause: '11(1)(b)', req: 'Right to access', desc: 'Provide identities of all other Data Fiduciaries and Data Processors with whom the data has been shared, with…', ob: F, controls: ['CTRL-024', 'CTRL-029', 'CTRL-030'] },
        { clause: '11(1)(c)', req: 'Right to access', desc: 'Provide any other prescribed information related to the data and its processing.', ob: F, controls: ['CTRL-024'] },
        { clause: '11(2)', req: 'Right to access', desc: 'Sub-clauses (b)–(c) do not apply to sharing with authorised fiduciaries for crime prevention/investigation etc…', ob: F, controls: ['CTRL-028'] },
        { clause: '12(1)', req: 'Correction & erasure', desc: 'Right to correction, completion, updating and erasure of personal data processed on consent/voluntary basis.', ob: F, controls: ['CTRL-025'] },
        { clause: '12(2)', req: 'Correction & erasure', desc: 'On request: correct inaccurate/misleading data, complete incomplete data, update data.', ob: F, controls: ['CTRL-010', 'CTRL-025'] },
        { clause: '12(3)', req: 'Correction & erasure', desc: 'Erase on request unless retention necessary for the specified purpose or required by law.', ob: F, controls: ['CTRL-015', 'CTRL-025'] },
        { clause: '13(1)', req: 'Grievance redressal', desc: 'Right to readily available means of grievance redressal for acts/omissions of fiduciary or consent manager.', ob: F, controls: ['CTRL-016'] },
        { clause: '13(2)', req: 'Grievance redressal', desc: 'Fiduciary/consent manager must respond within prescribed/published period.', ob: F, controls: ['CTRL-016'] },
        { clause: '13(3)', req: 'Grievance redressal', desc: 'Principal must exhaust grievance redressal before approaching the Board.', ob: P, controls: ['CTRL-016', 'CTRL-037'] },
        { clause: '14(1)', req: 'Nomination', desc: 'Principal may nominate an individual to exercise rights in the event of death or incapacity.', ob: F, controls: ['CTRL-026'] },
        { clause: '15(a)', req: 'Duties of Data Principal', desc: 'Comply with applicable laws while exercising rights.', ob: P, controls: ['CTRL-037'] },
        { clause: '15(b)', req: 'Duties of Data Principal', desc: 'Not impersonate another person when providing personal data.', ob: P, controls: ['CTRL-037'] },
        { clause: '15(c)', req: 'Duties of Data Principal', desc: 'Not suppress material information when providing data for documents/identity proof.', ob: P, controls: ['CTRL-037'] },
        { clause: '15(d)', req: 'Duties of Data Principal', desc: 'Not register a false or frivolous grievance or complaint.', ob: P, controls: ['CTRL-037'] },
        { clause: '15(e)', req: 'Duties of Data Principal', desc: 'Furnish only verifiably authentic information when exercising correction/erasure.', ob: P, controls: ['CTRL-037'] }
      ]
    },
    {
      key: 'IV', title: 'Chapter IV — Special Provisions', mapped: '4/6', pct: 67,
      rows: [
        { clause: '16(1)', req: 'Cross-border transfer', desc: 'Central Government may restrict transfer of personal data to notified countries/territories.', ob: F, controls: ['CTRL-030'] },
        { clause: '16(2)', req: 'Cross-border transfer', desc: 'Higher-protection laws in force are not restricted by this section.', ob: I, controls: [] },
        { clause: '17(1)', req: 'Exemptions', desc: 'Exemptions for enforcement, courts, prevention/investigation of offences, and prescribed classes.', ob: I, controls: ['CTRL-028'] },
        { clause: '17(2)', req: 'Exemptions', desc: 'State instrumentalities may be exempted by notification in specified interests.', ob: I, controls: [] },
        { clause: '17(3)', req: 'Exemptions', desc: 'Startup and research/statistical processing exemptions per notification.', ob: I, controls: ['CTRL-028'] },
        { clause: '17(5)', req: 'Exemptions', desc: 'Government may exempt certain fiduciary classes from specified provisions for a stated period.', ob: I, controls: ['CTRL-028'] }
      ]
    },
    {
      key: 'V', title: 'Chapter V — Data Protection Board of India', mapped: '2/5', pct: 40,
      rows: [
        { clause: '18–20', req: 'Board constitution', desc: 'Establishment, composition and qualifications of the Board.', ob: I, controls: [] },
        { clause: '27(1)', req: 'Board functions', desc: 'Direct urgent breach remediation, inquire into breaches/complaints, impose penalty.', ob: I, controls: ['CTRL-016'] },
        { clause: '27(2)', req: 'Board functions', desc: 'Board may issue binding directions to ensure compliance.', ob: I, controls: [] },
        { clause: '28(1)', req: 'Proceedings', desc: 'Board functions as an independent digital-by-design body for receiving complaints.', ob: I, controls: ['CTRL-016'] },
        { clause: '28(7)', req: 'Proceedings', desc: 'Board may conduct inquiries and summon persons per prescribed procedure.', ob: I, controls: [] }
      ]
    },
    {
      key: 'VI', title: 'Chapter VI — Penalties & Adjudication', mapped: '3/4', pct: 75,
      rows: [
        { clause: '33(1)', req: 'Penalties', desc: 'Board may impose monetary penalty per Schedule after inquiry for significant breach.', ob: I, controls: ['CTRL-016'], penalty: 'up to ₹250 crore' },
        { clause: 'Sch.1', req: 'Penalty schedule', desc: 'Security-safeguard failure up to ₹250 crore; breach-notification failure up to ₹200 crore; children up to ₹200 crore.', ob: F, controls: ['CTRL-015'], penalty: '₹200–250 crore' },
        { clause: '33(2)', req: 'Penalties', desc: 'Factors: nature/gravity/duration, type of data, repetition, gains/losses, mitigation.', ob: I, controls: ['CTRL-016'] },
        { clause: '34', req: 'Penalty proceeds', desc: 'Penalties are credited to the Consolidated Fund of India.', ob: I, controls: [] }
      ]
    }
  ]
};

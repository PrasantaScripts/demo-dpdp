// STATIC FIXTURE — swap to the API layer (src/api/monitor.api.js etc.) when dynamic data lands.
// Values transcribed from /references screenshots (Monitor section).

export const MONITOR = {
  kpis: [
    { key: 'score', label: 'Compliance score', value: '85', unit: '%', accent: 'ink', sub: '33 of 39 checks · 1 application' },
    { key: 'violations', label: 'Open violations', value: '5', tone: 'bad', accent: 'bad', sub: '2 high severity · org-wide' },
    { key: 'dsar', label: 'DSARs responded (QTD)', value: '42', accent: 'warn', sub: '6 open · 1 overdue · avg 11 days' },
    { key: 'consents', label: 'Active consents', value: '4,353', accent: 'info', sub: '4 purposes · 11 PII types · 1 application' },
    { key: 'dpia', label: 'DPIA coverage', value: '11', unit: '/11', accent: 'ink', sub: '2 activities at high residual risk' },
    { key: 'optin', label: 'Consent opt-in rate (30d)', value: '72.4', unit: '%', tone: 'orange', accent: 'orange', sub: 'signup 81% · orders 76% · marketing 54% · हि variants +6 pts' },
    { key: 'withdrawals', label: 'Withdrawals (30d)', value: '218', tone: 'bad', accent: 'bad', sub: '4.8% opt-out rate · propagation SLA met 96%' },
    { key: 'dropoff', label: 'Screen drop-off (30d)', value: '9.6', unit: '%', tone: 'warn', accent: 'warn', sub: 'closed without action · worst: marketing modal 14%' }
  ],

  violations: [
    {
      id: 'V-2026-014', severity: 'high', app: 'apnaMarket',
      title: 'CRM enrolment happens before consent is recorded',
      clause: 'S.6(1)', activity: 'CustomerAccountRegistration', detected_on: '2026-07-21',
      finding: 'auth/service.js enrols the user in the CRM (Segment / Klaviyo, cross-border) before any consent event exists in the ledger. S.6 requires consent prior to sharing personal data with a third party.',
      pii: ['EmailAddress', 'Name', 'PhoneNumber', 'Password'],
      trace: [
        { name: 'signup form', kind: 'ui' },
        { name: 'POST /api/auth/register', kind: 'api' },
        { name: 'auth/service.js', kind: 'code', hit: true },
        { name: 'enrollInCrm()', kind: 'code', broken: true, caption: 'Consent check absent on this edge' },
        { name: 'Segment / Klaviyo', kind: 'processor' }
      ]
    },
    {
      id: 'V-2026-015', severity: 'high', app: 'apnaMarket',
      title: 'Order data leaves for an external processor without encryption',
      clause: 'S.8(5)', activity: 'OrderProcessingAndDelivery', detected_on: '2026-07-21',
      finding: 'The nightly export job ships order rows (address, phone, payment reference) to the logistics processor over an unencrypted channel. S.8(5) requires reasonable security safeguards for personal data in transit.',
      pii: ['PostalAddress', 'PhoneNumber', 'PaymentCardInfo'],
      trace: [
        { name: 'orders db', kind: 'datastore' },
        { name: 'export-job.js', kind: 'code', hit: true },
        { name: 'SFTP (plain)', kind: 'edge', broken: true, caption: 'Encryption gap on export edge' },
        { name: 'LogisticsPartner_Delhivery', kind: 'processor' }
      ]
    },
    {
      id: 'V-2026-016', severity: 'medium', app: 'apnaMarket',
      title: '5 processing activities have no linked privacy notice',
      clause: 'S.5(1)', activity: 'Multiple (see detail)', detected_on: '2026-07-20',
      finding: 'Five RoPA activities collect personal data with no linked privacy notice in the graph. Under S.5(1) every consent request must be preceded or accompanied by a notice.',
      pii: ['EmailAddress', 'Name', 'DeviceIdentifier', 'IPAddress'],
      trace: [
        { name: 'RoPA register', kind: 'register', hit: true },
        { name: 'notice link', kind: 'edge', broken: true, caption: 'No notice bound' },
        { name: 'published notices', kind: 'docs' }
      ]
    },
    {
      id: 'V-2026-017', severity: 'medium', app: 'apnaMarket',
      title: 'Possible purpose bundling in all 4 published notices',
      clause: 'S.6(1)', activity: 'Notice lint', detected_on: '2026-07-19',
      finding: 'Notice lint flags language that bundles several processing purposes under one consent action across all four published notices. S.6(1) requires consent to be specific and unbundled per purpose.',
      pii: ['EmailAddress', 'Name'],
      trace: [
        { name: 'published notices', kind: 'docs', hit: true },
        { name: 'notice lint', kind: 'check', broken: true, caption: 'Purpose bundling flagged' }
      ]
    },
    {
      id: 'V-2026-018', severity: 'low', app: 'apnaMarket',
      title: 'Legal basis on 11 RoPA records is inferred, not confirmed',
      clause: 'S.4', activity: 'RoPA register', detected_on: '2026-07-18',
      finding: 'ropa-autobuilder inferred "Consent (DPDP S.6)" as the legal basis on all 11 records from static analysis. S.4 requires a confirmed lawful ground per processing activity — the Data Fiduciary must confirm each.',
      pii: [],
      trace: [
        { name: 'lineage graph', kind: 'graph', hit: true },
        { name: 'ropa-autobuilder', kind: 'code' },
        { name: 'RoPA register', kind: 'register' }
      ]
    }
  ],

  dpia: [
    {
      key: 'identity', name: 'Customer identity & onboarding', app: 'apnaMarket',
      residual: 'high', line: '4 activities · 1 open high finding',
      activities: [
        { activity: 'CustomerAccountRegistration', inherent: 'high', residual: 'high', last_assessed: '2026-07-20', findings: ['Pre-consent CRM enrolment (V-2026-014) still open'], mitigations: ['consent-ledger gate', 'hash passwords at rest'] },
        { activity: 'UserAuthentication', inherent: 'medium', residual: 'low', last_assessed: '2026-07-20', findings: [], mitigations: ['bcrypt', 'rate limiting'] },
        { activity: 'ProfileManagement', inherent: 'medium', residual: 'medium', last_assessed: '2026-07-19', findings: [], mitigations: ['field-level authz'] },
        { activity: 'ConsentNoticeAndRecording', inherent: 'low', residual: 'low', last_assessed: '2026-07-19', findings: [], mitigations: ['hash-chained ledger'] }
      ]
    },
    {
      key: 'commerce', name: 'Commerce & fulfilment', app: 'apnaMarket',
      residual: 'high', line: '2 activities · encryption gap on export edge',
      activities: [
        { activity: 'OrderProcessingAndDelivery', inherent: 'high', residual: 'high', last_assessed: '2026-07-21', findings: ['Unencrypted export to logistics processor (V-2026-015)'], mitigations: ['contract clause pending', 'TLS migration planned'] },
        { activity: 'TransactionalOrderCommunication', inherent: 'medium', residual: 'medium', last_assessed: '2026-07-19', findings: [], mitigations: ['template-locked sends'] }
      ]
    },
    {
      key: 'marketing', name: 'Marketing & engagement', app: 'apnaMarket',
      residual: 'medium', line: '4 activities · purpose bundling flagged',
      activities: [
        { activity: 'MarketingCommunications', inherent: 'medium', residual: 'medium', last_assessed: '2026-07-19', findings: ['Purpose bundling in published notices (V-2026-017)'], mitigations: ['per-purpose toggles live'] },
        { activity: 'PromotionalNotifications', inherent: 'medium', residual: 'medium', last_assessed: '2026-07-18', findings: [], mitigations: [] },
        { activity: 'PersonalisationAndRecommendation', inherent: 'low', residual: 'low', last_assessed: '2026-07-18', findings: [], mitigations: [] },
        { activity: 'LocationBasedOffers', inherent: 'medium', residual: 'medium', last_assessed: '2026-07-18', findings: [], mitigations: ['geo precision reduced'] }
      ]
    },
    {
      key: 'analytics', name: 'Platform analytics', app: 'apnaMarket',
      residual: 'low', line: '1 activity · assessed clean',
      activities: [
        { activity: 'DeviceAnalytics', inherent: 'low', residual: 'low', last_assessed: '2026-07-17', findings: [], mitigations: ['IP truncation'] }
      ]
    }
  ],

  dsar_perf: {
    responded_qtd: 42, open_now: 6, overdue: 1,
    line: '95% answered inside the 90-day window · median first response 2 days ·',
    line_link: '3 new awaiting triage'
  },

  vendors: {
    active: 3, in_progress: 1, expiring: 1, missing: 1,
    line: '6 third parties receive personal data (from the lineage graph and vendors added by hand) · 3 need contract work'
  },

  vault: {
    total: '4,353',
    purposes: [
      { title: 'Account creation & profile management', count: '1,642', pct: 100 },
      { title: 'Order placement, payment & delivery', count: '1,287', pct: 78 },
      { title: 'Personalisation, marketing & promos', count: '828', pct: 50 },
      { title: 'Device analytics & consent audit', count: '596', pct: 36 }
    ],
    pii: [
      { label: 'BehavioralData', count: '828' },
      { label: 'DeviceIdentifier', count: '596' },
      { label: 'DeviceInfo', count: '596' },
      { label: 'EmailAddress', count: '3,757' },
      { label: 'GeoLocation', count: '1,287' },
      { label: 'IPAddress', count: '596' },
      { label: 'Name', count: '3,757' },
      { label: 'Password', count: '1,642' },
      { label: 'PaymentCardInfo', count: '1,287' },
      { label: 'PhoneNumber', count: '2,929' },
      { label: 'PostalAddress', count: '1,287' }
    ]
  },

  graph_validation: {
    total: 39, pass: 33, review: 4, fail: 2,
    legend: [
      { label: '33 pass', color: '#2f7a5b' },
      { label: '4 review — notice lint verdicts', color: '#c07a10' },
      { label: '2 fail — mapped to violations above', color: '#c23c17' }
    ]
  },

  notices: {
    published: 4, without_notice: 5, checks: '0/4',
    gaps: 'Top gaps: purpose bundling on all published notices (S.6(1)) · language coverage 1–2 of 23 (S.5(3))'
  },

  breach_templates: {
    en: {
      title: 'Breach notification letter — principal (English)',
      body: `<Date>

Contact Name
Company X Name
Address 1
Address 2
City, Region
Country

Dear <Customer Name>,

Re: Breach Notification

We are writing to inform you of a personal data breach affecting your account, as required under the Digital Personal Data Protection Act, 2023.

What happened: <summary of the incident and when it was detected>.
Data involved: <PII categories in scope>.
What we are doing: containment steps, DPBI notification, and remediation.
What you can do: <recommended principal actions>.

You may contact our Grievance Officer (grievance@reddington.example) and, if unsatisfied, complain to the Data Protection Board of India (DPBI).

Sincerely,
Data Protection Office`
    },
    hi: {
      title: 'उल्लंघन सूचना पत्र — प्रधान (हिन्दी)',
      body: `<दिनांक>

प्रिय <ग्राहक का नाम>,

विषय: व्यक्तिगत डेटा उल्लंघन की सूचना

डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अंतर्गत हम आपको आपके खाते को प्रभावित करने वाले डेटा उल्लंघन की सूचना दे रहे हैं।

क्या हुआ: <घटना का सारांश>।
शामिल डेटा: <PII श्रेणियाँ>।
हम क्या कर रहे हैं: रोकथाम, DPBI को सूचना, एवं सुधारात्मक कदम।

आप हमारे शिकायत अधिकारी (grievance@reddington.example) से संपर्क कर सकते हैं और असंतुष्ट रहने पर भारतीय डेटा संरक्षण बोर्ड (DPBI) में शिकायत दर्ज कर सकते हैं।

सादर,
डेटा संरक्षण कार्यालय`
    },
    bn: {
      title: 'লঙ্ঘন বিজ্ঞপ্তি পত্র — প্রিন্সিপাল (বাংলা)',
      body: `<তারিখ>

প্রিয় <গ্রাহকের নাম>,

বিষয়: ব্যক্তিগত ডেটা লঙ্ঘনের বিজ্ঞপ্তি

ডিজিটাল ব্যক্তিগত ডেটা সুরক্ষা আইন, ২০২৩ অনুযায়ী আমরা আপনাকে আপনার অ্যাকাউন্ট প্রভাবিত করা একটি ডেটা লঙ্ঘন সম্পর্কে জানাচ্ছি।

কী ঘটেছে: <ঘটনার সারাংশ>।
জড়িত ডেটা: <PII বিভাগ>।
আমরা কী করছি: নিয়ন্ত্রণ, DPBI-কে অবহিতকরণ ও প্রতিকার।

আপনি আমাদের অভিযোগ কর্মকর্তার (grievance@reddington.example) সাথে যোগাযোগ করতে পারেন এবং অসন্তুষ্ট হলে DPBI-তে অভিযোগ করতে পারেন।

বিনীত,
ডেটা সুরক্ষা দপ্তর`
    }
  }
};

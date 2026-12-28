// STATIC FIXTURE — swap to the API layer (src/api/consent.api.js) when dynamic data lands.
// Values transcribed from /references screenshots (Consent management).

export const CONSENT = {
  crumb: 'Design & publish consent screens · S.6 affirmative action · S.5(1) notice link',
  intro: "Design capture widgets — a consent banner and its preference center, opened by the launcher — with purpose-level toggles, branding and language variants, then publish to the consuming application. Data-item menus are resolved from each activity's RoPA record.",
  screens: [
    {
      id: 'SCR-001', name: 'Signup & profile consent', app: 'apnaMarket',
      widget: 'Consent banner', langs: 'EN/HI', status: 'published · v3', tone: 'ok',
      purposes_line: '2 purposes · 6 items', updated: '2026-07-18',
      brand_accent: 0,
      languages: { en: false, hi: true, bn: false },
      purposes: [
        {
          key: 'CustomerAccountRegistration', notice: 'no notice', items_line: '4/4 items',
          desc: 'Collects name, email, phone and password at sign-up, hashes the password, creates the User row, and enrolls the new customer into a third-party CRM.',
          items: [
            { label: 'EmailAddress', on: true },
            { label: 'Name', on: true },
            { label: 'Password', on: true },
            { label: 'PhoneNumber', on: true }
          ],
          retention: 'Retention: as per the privacy notice (notice pending for this activity)'
        },
        {
          key: 'MarketingCommunications', notice: 'notice bound', items_line: '2/2 items',
          desc: "Sends (logs) the post-purchase marketing email; the `sent` flag is gated on marketing_emails consent read at checkout time.",
          items: [
            { label: 'EmailAddress', on: true },
            { label: 'Name', on: false }
          ],
          preview_items: ['EmailAddress', 'BehavioralData'],
          retention: 'Retention: Until consent withdrawn or account closure'
        }
      ],
      add_purpose_options: ['ConsentNoticeAndRecording', 'ProfileManagement', 'UserAuthentication'],
      lint: [
        { ok: true, text: 'At least one purpose with data items', ref: 'S.6(1)' },
        { ok: true, text: 'Purpose-level granularity — one toggle per purpose', ref: 'S.6(1)' },
        { ok: true, text: 'No pre-ticked toggles — all default to opt-out', ref: 'S.6(1)' },
        { ok: false, text: 'Every purpose bound to a published notice', detail: 'No notice for: CustomerAccountRegistration — design in Notice design first.', ref: 'S.5(1)' },
        { ok: true, text: 'Withdrawal, grievance & DPBI links included', ref: 'S.5(1)(ii) · (iii)' },
        { ok: true, text: 'Language variants beyond English', ref: 'S.5(3)' }
      ],
      lint_line: 'DESIGN LINT · 5/6 PASSING',
      publish_label: 'Publish update (v4)',
      publish_note: 'Triggers & delivery are handled by the consent SDK after publish.'
    },
    {
      id: 'SCR-002', name: 'Analytics consent form', app: 'apnaMarket',
      widget: 'Consent banner', langs: 'EN', status: 'draft', tone: 'warn',
      purposes_line: '1 purpose · 2 items', updated: '2026-07-16',
      brand_accent: 1,
      languages: { en: true, hi: false, bn: false },
      purposes: [
        {
          key: 'DeviceAnalytics', notice: 'notice bound', items_line: '2/2 items',
          desc: 'Captures device identifier and truncated IP for product analytics and consent-audit evidence.',
          items: [
            { label: 'DeviceIdentifier', on: true },
            { label: 'IPAddress', on: true }
          ],
          retention: 'Retention: 18 months rolling from last analytics event'
        }
      ],
      add_purpose_options: ['PersonalisationAndRecommendation'],
      lint: [
        { ok: true, text: 'At least one purpose with data items', ref: 'S.6(1)' },
        { ok: true, text: 'Purpose-level granularity — one toggle per purpose', ref: 'S.6(1)' },
        { ok: true, text: 'No pre-ticked toggles — all default to opt-out', ref: 'S.6(1)' },
        { ok: true, text: 'Every purpose bound to a published notice', ref: 'S.5(1)' },
        { ok: true, text: 'Withdrawal, grievance & DPBI links included', ref: 'S.5(1)(ii) · (iii)' },
        { ok: false, text: 'Language variants beyond English', detail: 'English only — add हिन्दी / বাংলা variants.', ref: 'S.5(3)' }
      ],
      lint_line: 'DESIGN LINT · 5/6 PASSING',
      publish_label: 'Publish (v1)',
      publish_note: 'Triggers & delivery are handled by the consent SDK after publish.'
    },
    {
      id: 'SCR-003', name: 'Privacy preference center', app: 'apnaMarket',
      widget: 'Preference center', langs: 'EN/HI/BN', status: 'published · v1', tone: 'ok',
      purposes_line: '3 purposes · 4 items', updated: '2026-07-10',
      brand_accent: 0,
      languages: { en: true, hi: true, bn: true },
      purposes: [
        {
          key: 'MarketingCommunications', notice: 'notice bound', items_line: '2/2 items',
          desc: 'Post-purchase marketing email preferences.',
          items: [{ label: 'EmailAddress', on: true }, { label: 'Name', on: true }],
          retention: 'Retention: Until consent withdrawn or account closure'
        },
        {
          key: 'PromotionalNotifications', notice: 'notice bound', items_line: '1/1 items',
          desc: 'Push notification preferences for promotions.',
          items: [{ label: 'DeviceIdentifier', on: true }],
          retention: 'Retention: Until consent withdrawn'
        },
        {
          key: 'LocationBasedOffers', notice: 'notice bound', items_line: '1/1 items',
          desc: 'Location-based offers near the principal.',
          items: [{ label: 'GeoLocation', on: true }],
          retention: 'Retention: 30 days rolling'
        }
      ],
      add_purpose_options: ['DeviceAnalytics'],
      lint: [
        { ok: true, text: 'At least one purpose with data items', ref: 'S.6(1)' },
        { ok: true, text: 'Purpose-level granularity — one toggle per purpose', ref: 'S.6(1)' },
        { ok: true, text: 'No pre-ticked toggles — all default to opt-out', ref: 'S.6(1)' },
        { ok: true, text: 'Every purpose bound to a published notice', ref: 'S.5(1)' },
        { ok: true, text: 'Withdrawal, grievance & DPBI links included', ref: 'S.5(1)(ii) · (iii)' },
        { ok: true, text: 'Language variants beyond English', ref: 'S.5(3)' }
      ],
      lint_line: 'DESIGN LINT · 6/6 PASSING',
      publish_label: 'Publish update (v2)',
      publish_note: 'Triggers & delivery are handled by the consent SDK after publish.'
    }
  ],
  widget_types: ['Consent banner', 'Preference center'],
  brand_accents: ['#e05a00', '#2f6d80', '#c23c17', '#c07a10'],
  preview: {
    footer_rights: 'Withdraw anytime (as easily as given) · Grievance Officer · Complain to DPBI',
    agree: 'I agree to the selected purposes',
    not_now: 'Not now',
    note: 'Toggles default to opt-out. Accepting records one hash-chained ledger event per opted-in purpose.'
  }
};

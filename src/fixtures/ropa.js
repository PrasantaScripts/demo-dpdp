// STATIC FIXTURE — swap to the API layer when dynamic data lands.
// Values transcribed from /references screenshots (RoPA register).

export const ROPA = {
  crumb: 'S.8 · S.10 · Rule 13 — built from the lineage graph',
  toolbar_line: '11 of 11 activities · built by ropa-autobuilder from the lineage graph',
  records: [
    {
      id: 'ROPA-001', activity: 'ConsentNoticeAndRecording', stores: 'AnalyticsEvent; ConsentEvent',
      pii_count: 2, transfers: 'domestic', notice: 'notice gap', app: 'apnaMarket',
      purpose: 'Serves the active privacy notice and purpose catalog, and records every consent decision (with IP + user-agent as audit evidence) through the single write path POST /api/consents/decisions.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'missing — gap', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['DeviceIdentifier', 'IPAddress'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-5', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    },
    {
      id: 'ROPA-002', activity: 'CustomerAccountRegistration', stores: 'EmailLog; Order; User',
      pii_count: 4, transfers: 'cross-border', notice: 'notice gap', app: 'apnaMarket',
      purpose: 'Collects name, email, phone and password at sign-up, hashes the password, creates the User row, and enrolls the new customer into a third-party CRM.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'missing — gap', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'Name', 'Password', 'PhoneNumber'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-5', 'DPDP-Sec-6', 'DPDP-Sec-8'],
      recipients: 'CRM_Segment_Klaviyo (crm) — USA, cross-border.'
    },
    {
      id: 'ROPA-003', activity: 'DeviceAnalytics', stores: 'AnalyticsEvent; ConsentEvent',
      pii_count: 2, transfers: 'cross-border', notice: 'linked', app: 'apnaMarket',
      purpose: 'Captures device identifier and truncated IP for product analytics and consent-audit evidence.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['DeviceIdentifier', 'IPAddress'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6'],
      recipients: 'Google_Analytics (analytics) — USA, cross-border.'
    },
    {
      id: 'ROPA-004', activity: 'LocationBasedOffers', stores: 'Order',
      pii_count: 1, transfers: 'domestic', notice: 'linked', app: 'apnaMarket',
      purpose: 'Shows offers near the principal based on order-delivery geolocation.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['GeoLocation'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    },
    {
      id: 'ROPA-005', activity: 'MarketingCommunications', stores: 'EmailLog; Order; User',
      pii_count: 2, transfers: 'domestic', notice: 'linked', app: 'apnaMarket',
      purpose: 'Sends (logs) the post-purchase marketing email; the sent flag is gated on marketing_emails consent read at checkout time.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'Name'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-5', 'DPDP-Sec-6'],
      recipients: 'CRM_Segment_Klaviyo (crm) — USA, cross-border.'
    },
    {
      id: 'ROPA-006', activity: 'OrderProcessingAndDelivery', stores: 'Address; EmailLog; Order; User; ViewEvent',
      pii_count: 7, transfers: 'cross-border', notice: 'linked', app: 'apnaMarket',
      purpose: 'Processes cart, payment and delivery for each order; shares order data with payment, logistics, ad-tech and analytics processors.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'GeoLocation', 'Name', 'PaymentCardInfo', 'PhoneNumber', 'PostalAddress', 'ViewEvent'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6', 'DPDP-Sec-8'],
      recipients: 'Facebook_Pixel (ad-tech); Google_Analytics (analytics); LogisticsPartner_Delhivery (logistics); PaymentGateway_Razorpay (payment).'
    },
    {
      id: 'ROPA-007', activity: 'PersonalisationAndRecommendation', stores: 'ViewEvent',
      pii_count: 1, transfers: 'domestic', notice: 'linked', app: 'apnaMarket',
      purpose: 'Builds product recommendations from view events.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['BehavioralData'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    },
    {
      id: 'ROPA-008', activity: 'ProfileManagement', stores: 'Address; EmailLog; Order; User',
      pii_count: 4, transfers: 'domestic', notice: 'notice gap', app: 'apnaMarket',
      purpose: 'Lets the principal view and edit profile fields (name, phone, addresses); every change is written to the User and Address rows.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'missing — gap', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'Name', 'PhoneNumber', 'PostalAddress'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-5', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    },
    {
      id: 'ROPA-009', activity: 'PromotionalNotifications', stores: 'MISSING — GAP',
      pii_count: 1, transfers: 'domestic', notice: 'linked', app: 'apnaMarket',
      purpose: 'Sends promotional push notifications to opted-in devices.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'linked', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['DeviceIdentifier'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    },
    {
      id: 'ROPA-010', activity: 'TransactionalOrderCommunication', stores: 'EmailLog; Order; User',
      pii_count: 2, transfers: 'domestic', notice: 'notice gap', app: 'apnaMarket',
      purpose: 'Sends order confirmation and delivery-status emails for each placed order.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'missing — gap', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'Name'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-5', 'DPDP-Sec-6'],
      recipients: 'AWS SES (email delivery) — India.'
    },
    {
      id: 'ROPA-011', activity: 'UserAuthentication', stores: 'EmailLog; User',
      pii_count: 2, transfers: 'domestic', notice: 'notice gap', app: 'apnaMarket',
      purpose: 'Verifies credentials on login and records the auth event in the email log.',
      legal_basis: 'Consent (DPDP S.6) [INFERRED — confirm with Data Fiduciary]',
      notice_pill: 'missing — gap', children: 'No', registered: '2026-07-22',
      source: 'lineage-graph (read-only static analysis)',
      pii: ['EmailAddress', 'Password'],
      clauses: ['DPDP-Rule-3', 'DPDP-Sec-4', 'DPDP-Sec-6'],
      recipients: 'No third-party recipients identified on this activity.'
    }
  ]
};

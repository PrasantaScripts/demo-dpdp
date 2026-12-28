// Purposes: why each application collects personal data. Notices, consent
// screens, the consent vault and the RoPA register all point at these keys.
//
// pii_types must be codes from fixtures/pii.js (the PII catalogue).
// retention_text is quoted word for word by the notices (design check N9).
// lawful_basis is consent unless a purpose says 'legitimate_use': those need no
// consent (Section 7), so they have no notice or switch and are listed under
// "Uses without consent".
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

export const PURPOSES = [
  // --- Store -------------------------------------------------------------
  {
    id: 'purpose-signup', application_id: APP_STORE, key: 'account_signup', title: 'Account sign-up',
    pii_types: ['Name', 'EmailAddress', 'PhoneNumber', 'Password'],
    retention_text: 'until you close your account',
    ropa_activity: 'Creates your shopping account and keeps you signed in',
    status: 'active', recipients: [], source: null
  },
  {
    id: 'purpose-delivery', application_id: APP_STORE, key: 'order_delivery', title: 'Order delivery',
    pii_types: ['Name', 'ShippingAddress', 'PhoneNumber', 'PurchaseHistory'],
    retention_text: '8 years after the order',
    ropa_activity: 'Packs, ships and tracks the orders you place',
    status: 'active', recipients: [{ name: 'Gatishil Couriers', processor_ids: ['proc-gatishil'], pii_types: ['Name', 'ShippingAddress', 'PhoneNumber'] }],
    source: null
  },
  {
    id: 'purpose-payments', application_id: APP_STORE, key: 'payments', title: 'Payment processing',
    pii_types: ['Name', 'PaymentCardInfo', 'BillingAddress'],
    retention_text: '8 years after the payment',
    ropa_activity: 'Takes payment for your orders and handles refunds',
    status: 'active', recipients: [{ name: 'Tijori Payments', processor_ids: ['proc-tijori'], pii_types: ['Name', 'PaymentCardInfo'] }],
    source: null
  },
  {
    // Story 3: the festive campaign sends this data to a vendor with no
    // contract, and the purpose has no notice yet.
    id: 'purpose-marketing', application_id: APP_STORE, key: 'festive_offers', title: 'Festive offers',
    pii_types: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'],
    retention_text: 'until you withdraw consent',
    ropa_activity: 'Sends sale alerts by SMS, WhatsApp and email',
    status: 'active', recipients: [{ name: 'Sandesa Reach', processor_ids: ['proc-sandesa'], pii_types: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'] }],
    source: null
  },
  {
    id: 'purpose-recommendations', application_id: APP_STORE, key: 'recommendations', title: 'Personalised recommendations',
    pii_types: ['BrowsingHistory', 'PurchaseHistory', 'DeviceIdentifier'],
    retention_text: '12 months after your last visit',
    ropa_activity: 'Suggests products based on what you view and buy',
    status: 'active', recipients: [{ name: 'Ganit Analytics', processor_ids: ['proc-ganit'], pii_types: ['BrowsingHistory', 'DeviceIdentifier'] }],
    source: null
  },
  {
    id: 'purpose-support', application_id: APP_STORE, key: 'customer_support', title: 'Customer support',
    pii_types: ['Name', 'EmailAddress', 'PhoneNumber', 'SupportTickets'],
    retention_text: '2 years after the ticket is closed',
    ropa_activity: 'Answers your questions and complaints about orders',
    status: 'active', recipients: [{ name: 'Sahayak Helpdesk', processor_ids: ['proc-sahayak'], pii_types: ['Name', 'EmailAddress', 'SupportTickets'] }],
    source: null
  },

  {
    id: 'purpose-tax', application_id: APP_STORE, key: 'tax_reporting', title: 'GST and tax reporting',
    pii_types: ['Name', 'BillingAddress', 'TransactionHistory'],
    retention_text: '8 years after the order', ropa_activity: null, status: 'active', recipients: [], source: null,
    lawful_basis: 'legitimate_use', legitimate_use_clause: '7(d)', legitimate_use_note: 'Tax law requires us to report sales'
  },
  {
    id: 'purpose-court', application_id: APP_STORE, key: 'court_orders', title: 'Court orders',
    pii_types: ['Name', 'EmailAddress', 'PurchaseHistory'],
    retention_text: 'until the case is closed', ropa_activity: null, status: 'active', recipients: [], source: null,
    lawful_basis: 'legitimate_use', legitimate_use_clause: '7(e)', legitimate_use_note: 'We must follow orders and decrees of a court'
  },

  // --- Rewards -----------------------------------------------------------
  {
    id: 'purpose-loyalty', application_id: APP_REWARDS, key: 'loyalty_points', title: 'Loyalty points',
    pii_types: ['Name', 'PhoneNumber', 'PurchaseHistory'],
    retention_text: 'until you leave the programme',
    ropa_activity: 'Adds and redeems points on your purchases',
    status: 'active', recipients: [{ name: 'Uphaar Gift Cards', processor_ids: ['proc-uphaar'], pii_types: ['Name', 'PhoneNumber'] }],
    source: null
  },
  {
    id: 'purpose-referrals', application_id: APP_REWARDS, key: 'referral_programme', title: 'Referral programme',
    pii_types: ['Name', 'PhoneNumber', 'ReferralSource'],
    retention_text: '6 months after the referral',
    ropa_activity: 'Rewards you when a friend you invite places an order',
    status: 'active', recipients: [], source: null
  },
  {
    id: 'purpose-surveys', application_id: APP_REWARDS, key: 'member_surveys', title: 'Member surveys',
    pii_types: ['Name', 'EmailAddress', 'FeedbackComments'],
    retention_text: '1 year after the survey',
    ropa_activity: 'Asks how you liked your orders and rewards',
    status: 'active', recipients: [{ name: 'Pratibimb Surveys', processor_ids: ['proc-pratibimb'], pii_types: ['Name', 'EmailAddress', 'FeedbackComments'] }],
    source: null
  },

  {
    id: 'purpose-reward-tax', application_id: APP_REWARDS, key: 'reward_tax', title: 'Tax on high-value rewards',
    pii_types: ['Name', 'PANNumber'],
    retention_text: '8 years after the reward', ropa_activity: null, status: 'active', recipients: [], source: null,
    lawful_basis: 'legitimate_use', legitimate_use_clause: '7(d)', legitimate_use_note: 'Tax law requires us to report high-value rewards'
  },

  // --- Seller Hub --------------------------------------------------------
  {
    id: 'purpose-seller-kyc', application_id: APP_SELLER, key: 'seller_verification', title: 'Seller verification',
    pii_types: ['Name', 'PANNumber', 'GSTIN', 'BankAccountNumber'],
    retention_text: '8 years after the seller account closes',
    ropa_activity: 'Checks the identity and tax registration of new sellers',
    status: 'active', recipients: [{ name: 'Pehchaan Verify', processor_ids: ['proc-pehchaan'], pii_types: ['Name', 'PANNumber', 'GSTIN'] }],
    source: null
  },
  {
    id: 'purpose-seller-payouts', application_id: APP_SELLER, key: 'seller_payouts', title: 'Seller payouts',
    pii_types: ['Name', 'BankAccountNumber', 'IFSCCode'],
    retention_text: '8 years after the payout',
    ropa_activity: 'Pays sellers for the orders they fulfil',
    status: 'active', recipients: [{ name: 'Kosh Payouts', processor_ids: ['proc-kosh'], pii_types: ['Name', 'BankAccountNumber', 'IFSCCode'] }],
    source: null
  },
  {
    id: 'purpose-seller-tax', application_id: APP_SELLER, key: 'seller_tax_reporting', title: 'GST and TDS reporting',
    pii_types: ['Name', 'PANNumber', 'GSTIN'],
    retention_text: '8 years after the payout', ropa_activity: null, status: 'active', recipients: [], source: null,
    lawful_basis: 'legitimate_use', legitimate_use_clause: '7(d)', legitimate_use_note: 'Tax law requires us to report payouts to sellers'
  }
];

export function purposesOf(applicationId) {
  return PURPOSES.filter((purpose) => purpose.application_id === applicationId);
}

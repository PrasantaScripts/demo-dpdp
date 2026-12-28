// Processing activities: the record of processing (RoPA register). Each one
// belongs to one application and one purpose. Vendors, violations, the DSAR
// "Data located" tab and the DPIA panel all point at these activity ids.
//
//   stores      the tables the activity reads or writes
//   vendors     vendor codes (data/vendors.js) that receive its data
//   transfers   'domestic' | 'cross-border' | 'verification-needed'
//   children    'No' | 'Safeguarded' | 'Gap' | 'Not in scope' | 'Not assessed'
//   registered  days ago the activity entered the register
//   clauses     the DPDP clauses it engages, as written in the app's clause library
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

export const ACTIVITIES = [
  // --- Store -------------------------------------------------------------
  {
    activity_id: 'act-registration', application_id: APP_STORE, activity: 'CustomerAccountRegistration',
    purpose_key: 'account_signup', description: 'Create and keep a shopping account so customers can sign in, save addresses and see past orders.',
    legal_basis: 'Consent', stores: ['customers', 'auth_sessions'], vendors: ['VND-001'],
    pii: ['Name', 'EmailAddress', 'PhoneNumber', 'Password'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 210, clauses: ['S.4(1)(a)', 'S.5(1)(i)', 'S.6(1)', 'S.8(5)']
  },
  {
    activity_id: 'act-delivery', application_id: APP_STORE, activity: 'OrderPlacementAndDelivery',
    purpose_key: 'order_delivery', description: 'Take orders, hand parcels to the courier and send delivery updates.',
    legal_basis: 'Consent', stores: ['orders', 'shipments'], vendors: ['VND-002'],
    pii: ['Name', 'ShippingAddress', 'PhoneNumber', 'PurchaseHistory'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 210, clauses: ['S.5(1)(i)', 'S.6(1)', 'S.8(2)', 'S.8(7)']
  },
  {
    activity_id: 'act-payments', application_id: APP_STORE, activity: 'PaymentProcessing',
    purpose_key: 'payments', description: 'Charge customers for orders and process refunds through the payment gateway.',
    legal_basis: 'Consent', stores: ['payments'], vendors: ['VND-003'],
    pii: ['Name', 'PaymentCardInfo', 'BillingAddress'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 205, clauses: ['S.6(1)', 'S.8(2)', 'S.8(5)']
  },
  {
    // Story 3: the campaign shares data with a vendor that has no contract.
    activity_id: 'act-festive', application_id: APP_STORE, activity: 'FestiveSaleCampaign',
    purpose_key: 'festive_offers', description: 'Send festive sale alerts by SMS, WhatsApp and email to customers who bought in the same category last year.',
    legal_basis: 'Consent', stores: ['customers', 'campaign_audiences'], vendors: ['VND-001'],
    pii: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'], transfers: 'domestic', children: 'Not assessed', children_flags: [],
    registered: 64, clauses: ['S.5(1)(i)', 'S.6(1)', 'S.6(4)', 'S.8(2)']
  },
  {
    activity_id: 'act-recommendations', application_id: APP_STORE, activity: 'ProductRecommendations',
    purpose_key: 'recommendations', description: 'Suggest products from what the customer views and buys.',
    legal_basis: 'Consent', stores: ['clickstream_events', 'customer_profiles'], vendors: ['VND-004'],
    pii: ['BrowsingHistory', 'PurchaseHistory', 'DeviceIdentifier'], transfers: 'cross-border', children: 'Gap',
    children_flags: ['S.9(3) — no age check before behavioural profiling'],
    registered: 150, clauses: ['S.6(1)', 'S.9(3)', 'S.16(1)']
  },
  {
    activity_id: 'act-support', application_id: APP_STORE, activity: 'CustomerSupportDesk',
    purpose_key: 'customer_support', description: 'Answer customer questions and complaints about orders, returns and refunds.',
    legal_basis: 'Consent', stores: ['support_tickets'], vendors: ['VND-005'],
    pii: ['Name', 'EmailAddress', 'PhoneNumber', 'SupportTickets'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 180, clauses: ['S.8(2)', 'S.8(7)', 'S.13(1)']
  },

  // --- Rewards -----------------------------------------------------------
  {
    activity_id: 'act-loyalty', application_id: APP_REWARDS, activity: 'LoyaltyPointsLedger',
    purpose_key: 'loyalty_points', description: 'Add points for every purchase and let members redeem them for gift cards.',
    legal_basis: 'Consent', stores: ['loyalty_accounts', 'points_ledger'], vendors: ['VND-007'],
    pii: ['Name', 'PhoneNumber', 'PurchaseHistory'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 120, clauses: ['S.6(1)', 'S.8(2)']
  },
  {
    activity_id: 'act-referrals', application_id: APP_REWARDS, activity: 'ReferralRewards',
    purpose_key: 'referral_programme', description: 'Invite friends by SMS and reward members when a friend places a first order.',
    legal_basis: 'Consent', stores: ['referrals'], vendors: [],
    pii: ['Name', 'PhoneNumber', 'ReferralSource'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 95, clauses: ['S.6(1)', 'S.7(a)']
  },
  {
    activity_id: 'act-surveys', application_id: APP_REWARDS, activity: 'MemberSurveys',
    purpose_key: 'member_surveys', description: 'Ask members how they liked their orders and rewards.',
    legal_basis: 'Consent', stores: ['survey_answers'], vendors: ['VND-008'],
    pii: ['Name', 'EmailAddress', 'FeedbackComments'], transfers: 'domestic', children: 'No', children_flags: [],
    registered: 70, clauses: ['S.6(1)', 'S.8(7)']
  },

  // --- Seller Hub --------------------------------------------------------
  {
    activity_id: 'act-seller-kyc', application_id: APP_SELLER, activity: 'SellerOnboardingKYC',
    purpose_key: 'seller_verification', description: 'Verify the identity, PAN and GST registration of every new seller.',
    legal_basis: 'Consent', stores: ['sellers', 'kyc_documents'], vendors: ['VND-009'],
    pii: ['Name', 'PANNumber', 'GSTIN', 'BankAccountNumber'], transfers: 'domestic', children: 'Not in scope', children_flags: [],
    registered: 160, clauses: ['S.6(1)', 'S.8(5)', 'S.8(7)']
  },
  {
    activity_id: 'act-seller-payouts', application_id: APP_SELLER, activity: 'SellerPayouts',
    purpose_key: 'seller_payouts', description: 'Pay sellers every week for the orders they fulfilled.',
    legal_basis: 'Consent', stores: ['payouts'], vendors: ['VND-010'],
    pii: ['Name', 'BankAccountNumber', 'IFSCCode'], transfers: 'domestic', children: 'Not in scope', children_flags: [],
    registered: 160, clauses: ['S.8(2)', 'S.8(5)']
  }
];

export function activitiesOf(applicationId) {
  return ACTIVITIES.filter((activity) => activity.application_id === applicationId);
}

export function activityById(activityId) {
  return ACTIVITIES.find((activity) => activity.activity_id === activityId) || null;
}

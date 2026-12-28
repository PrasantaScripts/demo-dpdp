// Consent screens built in the Consent manager. Each purpose block points at
// a purpose (data/purposes.js) and its published notice (data/notices.js).
// Translated blocks are written out for Hindi and Bengali.
//
// Every screen is a pair, as in the app: a consent banner (display_id) and its
// preference centre (prefcentre_id), with the same content. `launcher: false`
// hides the round button that opens the preference centre.
//
//   updated / published  days ago
import { APP_STORE, APP_REWARDS, APP_SELLER } from './company.js';

export const BRAND_ACCENTS = ['#0f766e', '#b45309', '#4756b8', '#b8496b'];

export const CONSENT_SCREENS = [
  {
    id: 'screen-signup', display_id: 'SCR-001', prefcentre_id: 'SCR-006', application_id: APP_STORE,
    name: { en: 'Sign-up consent', hi: 'साइन-अप सहमति', bn: 'সাইন-আপ সম্মতি' },
    accent_hex: '#0f766e',
    languages: ['en', 'hi', 'bn'],
    blocks: [
      {
        purpose_key: 'account_signup', notice_code: 'NTC-001',
        en: { title: 'Account sign-up', activity: 'Creates your shopping account and keeps you signed in', retention_text: 'until you close your account' },
        hi: { title: 'खाता पंजीकरण', activity: 'आपका शॉपिंग खाता बनाता है और आपको साइन-इन रखता है', retention_text: 'जब तक आप अपना खाता बंद नहीं करते' },
        bn: { title: 'অ্যাকাউন্ট নিবন্ধন', activity: 'আপনার শপিং অ্যাকাউন্ট তৈরি করে এবং আপনাকে সাইন-ইন রাখে', retention_text: 'আপনি অ্যাকাউন্ট বন্ধ না করা পর্যন্ত' }
      }
    ],
    status: 'published', version: 2, published: 95, updated: 95,
    approval: { status: 'approved', requested_by: 'user-rohan', approved_by: 'user-aparna', requested_days_ago: 96, approved_days_ago: 95, self_approved: false }
  },
  {
    id: 'screen-checkout', display_id: 'SCR-002', prefcentre_id: 'SCR-007', application_id: APP_STORE,
    name: { en: 'Checkout consent', hi: 'चेकआउट सहमति', bn: 'চেকআউট সম্মতি' },
    accent_hex: '#0f766e',
    languages: ['en', 'hi', 'bn'],
    blocks: [
      {
        purpose_key: 'order_delivery', notice_code: 'NTC-002',
        en: { title: 'Order delivery', activity: 'Packs, ships and tracks the orders you place', retention_text: '8 years after the order' },
        hi: { title: 'ऑर्डर डिलीवरी', activity: 'आपके ऑर्डर पैक करता है, भेजता है और ट्रैक करता है', retention_text: 'ऑर्डर के 8 वर्ष बाद तक' },
        bn: { title: 'অর্ডার ডেলিভারি', activity: 'আপনার অর্ডার প্যাক করে, পাঠায় এবং ট্র্যাক করে', retention_text: 'অর্ডারের পর ৮ বছর পর্যন্ত' }
      },
      {
        purpose_key: 'payments', notice_code: 'NTC-003',
        en: { title: 'Payment processing', activity: 'Takes payment for your orders and handles refunds', retention_text: '8 years after the payment' },
        hi: { title: 'भुगतान प्रक्रिया', activity: 'आपके ऑर्डर का भुगतान लेता है और रिफ़ंड संभालता है', retention_text: 'भुगतान के 8 वर्ष बाद तक' },
        bn: { title: 'পেমেন্ট প্রক্রিয়াকরণ', activity: 'আপনার অর্ডারের পেমেন্ট নেয় এবং রিফান্ড সামলায়', retention_text: 'পেমেন্টের পর ৮ বছর পর্যন্ত' }
      }
    ],
    status: 'published', version: 1, published: 68, updated: 68,
    approval: { status: 'approved', requested_by: 'user-rohan', approved_by: 'user-meera', requested_days_ago: 69, approved_days_ago: 68, self_approved: false }
  },
  {
    // Story 3: consent for the festive campaign is still not collected. The
    // screen cannot be published: its purpose has no published notice (C7).
    id: 'screen-festive', display_id: 'SCR-003', prefcentre_id: 'SCR-008', application_id: APP_STORE,
    name: { en: 'Festive offers opt-in' },
    accent_hex: '#b45309',
    languages: ['en'],
    blocks: [
      {
        purpose_key: 'festive_offers', notice_code: null,
        en: { title: 'Festive offers', activity: 'Sends sale alerts by SMS, WhatsApp and email', retention_text: 'until you withdraw consent' }
      }
    ],
    status: 'draft', version: 0, published: null, updated: 6,
    approval: { status: 'none', requested_by: null, approved_by: null, requested_days_ago: null, approved_days_ago: null, self_approved: false }
  },
  {
    id: 'screen-rewards', display_id: 'SCR-004', prefcentre_id: 'SCR-009', application_id: APP_REWARDS,
    name: { en: 'Rewards sign-up', hi: 'रिवॉर्ड्स साइन-अप' },
    // V-2026-028: the launcher is off, so members cannot withdraw in the app.
    launcher: false, accent_hex: '#b45309',
    languages: ['en', 'hi'],
    blocks: [
      {
        purpose_key: 'loyalty_points', notice_code: 'NTC-006',
        en: { title: 'Loyalty points', activity: 'Adds and redeems points on your purchases', retention_text: 'until you leave the programme' },
        hi: { title: 'लॉयल्टी पॉइंट', activity: 'आपकी खरीद पर पॉइंट जोड़ता और भुनाता है', retention_text: 'जब तक आप कार्यक्रम नहीं छोड़ते' }
      }
    ],
    status: 'published', version: 1, published: 135, updated: 135,
    approval: { status: 'approved', requested_by: 'user-farhan', approved_by: 'user-aparna', requested_days_ago: 136, approved_days_ago: 135, self_approved: false }
  },
  {
    id: 'screen-seller', display_id: 'SCR-005', prefcentre_id: 'SCR-010', application_id: APP_SELLER,
    name: { en: 'Seller onboarding consent' },
    accent_hex: '#4756b8',
    languages: ['en'],
    blocks: [
      {
        purpose_key: 'seller_verification', notice_code: 'NTC-008',
        en: { title: 'Seller verification', activity: 'Checks the identity and tax registration of new sellers', retention_text: '8 years after the seller account closes' }
      },
      {
        purpose_key: 'seller_payouts', notice_code: 'NTC-009',
        en: { title: 'Seller payouts', activity: 'Pays sellers for the orders they fulfil', retention_text: '8 years after the payout' }
      }
    ],
    status: 'published', version: 1, published: 77, updated: 77,
    approval: { status: 'approved', requested_by: 'user-revathi', approved_by: 'user-meera', requested_days_ago: 78, approved_days_ago: 77, self_approved: false }
  }
];

// Privacy notices, one per purpose. The bodies are checked live by the app's
// own notice checks (lib/noticeLint.js), so every published notice names each
// data item of its purpose, the purpose title, its retention period, how to
// withdraw, the grievance contact and the Data Protection Board — except
// NTC-002 (story 4), which leaves out the Board.
//
// Dates (published, requested, approved) are days ago.
import { COMPANY } from '../config.js';
import { APP_STORE, APP_REWARDS, APP_SELLER, ORGANIZATION } from './company.js';

const LEGAL_NAME = COMPANY.legalName;
const OFFICER = ORGANIZATION.grievance_contact.name;
const OFFICER_HI = 'अपर्णा कुलकर्णी';
const OFFICER_BN = 'অপর্ণা কুলকার্নি';
const EMAIL = ORGANIZATION.grievance_contact.email;

// --- Store: Account sign-up (NTC-001) --------------------------------------
const SIGNUP_EN = `Account sign-up notice

${LEGAL_NAME} collects your name, email address, phone number and password for Account sign-up. We use them to create your shopping account and keep you signed in. We keep this data until you close your account.

You can withdraw your consent at any time from Account settings, as easily as you gave it. If you withdraw, we will close your account.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. If you are not satisfied with our reply, you can complain to the Data Protection Board of India.`;

const SIGNUP_HI = `खाता पंजीकरण सूचना

${LEGAL_NAME} खाता पंजीकरण के लिए आपका नाम, ईमेल पता, फ़ोन नंबर और पासवर्ड लेता है। हम इनका उपयोग आपका शॉपिंग खाता बनाने और आपको साइन-इन रखने के लिए करते हैं। हम यह डेटा तब तक रखते हैं जब तक आप अपना खाता बंद नहीं करते।

आप किसी भी समय खाता सेटिंग्स से अपनी सहमति वापस ले सकते हैं, उतनी ही आसानी से जितनी आसानी से आपने दी थी। सहमति वापस लेने पर हम आपका खाता बंद कर देंगे।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी ${OFFICER_HI} को ${EMAIL} पर लिखें। यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।`;

const SIGNUP_BN = `অ্যাকাউন্ট নিবন্ধন বিজ্ঞপ্তি

${LEGAL_NAME} অ্যাকাউন্ট নিবন্ধনের জন্য আপনার নাম, ইমেল ঠিকানা, ফোন নম্বর এবং পাসওয়ার্ড সংগ্রহ করে। আপনার শপিং অ্যাকাউন্ট তৈরি করতে এবং আপনাকে সাইন-ইন রাখতে আমরা এগুলি ব্যবহার করি। আপনি অ্যাকাউন্ট বন্ধ না করা পর্যন্ত আমরা এই ডেটা রাখি।

আপনি যে কোনো সময় অ্যাকাউন্ট সেটিংস থেকে আপনার সম্মতি প্রত্যাহার করতে পারেন, ঠিক যতটা সহজে আপনি তা দিয়েছিলেন। সম্মতি প্রত্যাহার করলে আমরা আপনার অ্যাকাউন্ট বন্ধ করে দেব।

যে কোনো অভিযোগের জন্য আমাদের অভিযোগ আধিকারিক ${OFFICER_BN}কে ${EMAIL} ঠিকানায় লিখুন। আমাদের উত্তরে সন্তুষ্ট না হলে আপনি ভারতের ডেটা সুরক্ষা বোর্ডে অভিযোগ জানাতে পারেন।`;

// --- Store: Order delivery (NTC-002, story 4) --------------------------------
// The published text leaves out the Data Protection Board (check N6 fails).
// The AI-written original, kept by the app, still has that sentence.
const DELIVERY_EN = `Order delivery notice

To deliver what you buy, ${LEGAL_NAME} uses your name, shipping address, phone number and purchase history for Order delivery. We share your name, address and phone number with our courier, Gatishil Couriers. We keep order records for 8 years after the order, as tax law requires.

You can withdraw your consent at any time from Account settings. We will still deliver orders you have already placed.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}.`;

const DELIVERY_BOARD_EN = 'If you are not satisfied with our reply, you can complain to the Data Protection Board of India.';

const DELIVERY_HI = `ऑर्डर डिलीवरी सूचना

आपकी खरीदी हुई चीज़ें पहुँचाने के लिए ${LEGAL_NAME} ऑर्डर डिलीवरी हेतु आपका नाम, शिपिंग पता, फ़ोन नंबर और खरीद इतिहास उपयोग करता है। हम आपका नाम, पता और फ़ोन नंबर अपनी कूरियर कंपनी Gatishil Couriers के साथ साझा करते हैं। कर कानून के अनुसार हम ऑर्डर के रिकॉर्ड ऑर्डर के 8 वर्ष बाद तक रखते हैं।

आप किसी भी समय खाता सेटिंग्स से अपनी सहमति वापस ले सकते हैं। जो ऑर्डर आप पहले ही दे चुके हैं, वे फिर भी पहुँचाए जाएँगे।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी ${OFFICER_HI} को ${EMAIL} पर लिखें।`;

const DELIVERY_BOARD_HI = 'यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।';

const DELIVERY_BN = `অর্ডার ডেলিভারি বিজ্ঞপ্তি

আপনার কেনা জিনিস পৌঁছে দিতে ${LEGAL_NAME} অর্ডার ডেলিভারির জন্য আপনার নাম, শিপিং ঠিকানা, ফোন নম্বর এবং কেনাকাটার ইতিহাস ব্যবহার করে। আমরা আপনার নাম, ঠিকানা এবং ফোন নম্বর আমাদের কুরিয়ার সংস্থা Gatishil Couriers-এর সঙ্গে ভাগ করি। কর আইন অনুযায়ী আমরা অর্ডারের রেকর্ড অর্ডারের পর ৮ বছর পর্যন্ত রাখি।

আপনি যে কোনো সময় অ্যাকাউন্ট সেটিংস থেকে আপনার সম্মতি প্রত্যাহার করতে পারেন। আপনি আগেই যে অর্ডার দিয়েছেন, সেগুলি তবুও পৌঁছে দেওয়া হবে।

যে কোনো অভিযোগের জন্য আমাদের অভিযোগ আধিকারিক ${OFFICER_BN}কে ${EMAIL} ঠিকানায় লিখুন।`;

const DELIVERY_BOARD_BN = 'আমাদের উত্তরে সন্তুষ্ট না হলে আপনি ভারতের ডেটা সুরক্ষা বোর্ডে অভিযোগ জানাতে পারেন।';

// --- Store: Payment processing (NTC-003) ------------------------------------
const PAYMENTS_EN = `Payment processing notice

${LEGAL_NAME} uses your name, payment card info and billing address for Payment processing. Our payment gateway, Tijori Payments, handles your card details, and we never store your full card number. We keep payment records for 8 years after the payment, as tax law requires.

You can withdraw your consent at any time from Account settings. We will still process refunds for orders you have already paid for.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

const PAYMENTS_HI = `भुगतान प्रक्रिया सूचना

${LEGAL_NAME} भुगतान प्रक्रिया के लिए आपका नाम, भुगतान कार्ड की जानकारी और बिलिंग पता उपयोग करता है। हमारा पेमेंट गेटवे Tijori Payments आपके कार्ड का विवरण संभालता है, और हम आपका पूरा कार्ड नंबर कभी संग्रहीत नहीं करते। कर कानून के अनुसार हम भुगतान के रिकॉर्ड भुगतान के 8 वर्ष बाद तक रखते हैं।

आप किसी भी समय खाता सेटिंग्स से अपनी सहमति वापस ले सकते हैं। जिन ऑर्डरों का भुगतान आप कर चुके हैं, उनके रिफ़ंड हम फिर भी संसाधित करेंगे।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी ${OFFICER_HI} को ${EMAIL} पर लिखें। आप भारतीय डेटा संरक्षण बोर्ड में भी शिकायत कर सकते हैं।`;

const PAYMENTS_BN = `পেমেন্ট প্রক্রিয়াকরণ বিজ্ঞপ্তি

${LEGAL_NAME} পেমেন্ট প্রক্রিয়াকরণের জন্য আপনার নাম, পেমেন্ট কার্ডের তথ্য এবং বিলিং ঠিকানা ব্যবহার করে। আমাদের পেমেন্ট গেটওয়ে Tijori Payments আপনার কার্ডের বিবরণ সামলায়, এবং আমরা কখনও আপনার পুরো কার্ড নম্বর সংরক্ষণ করি না। কর আইন অনুযায়ী আমরা পেমেন্টের রেকর্ড পেমেন্টের পর ৮ বছর পর্যন্ত রাখি।

আপনি যে কোনো সময় অ্যাকাউন্ট সেটিংস থেকে আপনার সম্মতি প্রত্যাহার করতে পারেন। যে অর্ডারের দাম আপনি আগেই দিয়েছেন, সেগুলির রিফান্ড আমরা তবুও প্রক্রিয়া করব।

যে কোনো অভিযোগের জন্য আমাদের অভিযোগ আধিকারিক ${OFFICER_BN}কে ${EMAIL} ঠিকানায় লিখুন। আপনি ভারতের ডেটা সুরক্ষা বোর্ডেও অভিযোগ জানাতে পারেন।`;

// --- Store: Personalised recommendations (NTC-004, waiting for approval) ----
const RECOMMENDATIONS_EN = `Personalised recommendations notice

${LEGAL_NAME} uses your browsing history, purchase history and device identifier for Personalised recommendations. Our analytics partner, Ganit Analytics, processes this data in Singapore. We keep it for 12 months after your last visit.

You can withdraw your consent at any time from the Preference centre. You will then see the same products as every other visitor.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

const RECOMMENDATIONS_HI = `व्यक्तिगत सुझाव सूचना

${LEGAL_NAME} व्यक्तिगत सुझावों के लिए आपका ब्राउज़िंग इतिहास, खरीद इतिहास और डिवाइस पहचानकर्ता उपयोग करता है। हमारा एनालिटिक्स साझेदार Ganit Analytics यह डेटा सिंगापुर में संसाधित करता है। हम इसे आपकी अंतिम विज़िट के 12 महीने बाद तक रखते हैं।

आप किसी भी समय प्रेफ़रेंस सेंटर से अपनी सहमति वापस ले सकते हैं। इसके बाद आपको वही उत्पाद दिखेंगे जो हर दूसरे विज़िटर को दिखते हैं।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी ${OFFICER_HI} को ${EMAIL} पर लिखें। आप भारतीय डेटा संरक्षण बोर्ड में भी शिकायत कर सकते हैं।`;

// --- Store: Customer support (NTC-005, draft) --------------------------------
const SUPPORT_EN = `Customer support notice

${LEGAL_NAME} uses your name, email address, phone number and support tickets for Customer support. Our help desk software, Sahayak Helpdesk, stores your tickets. We keep them for 2 years after the ticket is closed.

You can withdraw your consent at any time. We will then reply to you by email only.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

// --- Rewards: Loyalty points (NTC-006) ---------------------------------------
const LOYALTY_EN = `Loyalty points notice

${LEGAL_NAME} uses your name, phone number and purchase history for Loyalty points. When you redeem points, our gift card partner, Uphaar Gift Cards, receives your name and phone number. We keep this data until you leave the programme.

You can withdraw your consent at any time from the Rewards page. Your unused points will then expire.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

const LOYALTY_HI = `लॉयल्टी पॉइंट सूचना

${LEGAL_NAME} लॉयल्टी पॉइंट के लिए आपका नाम, फ़ोन नंबर और खरीद इतिहास उपयोग करता है। जब आप पॉइंट भुनाते हैं, तो हमारा गिफ़्ट कार्ड साझेदार Uphaar Gift Cards आपका नाम और फ़ोन नंबर प्राप्त करता है। हम यह डेटा तब तक रखते हैं जब तक आप कार्यक्रम नहीं छोड़ते।

आप किसी भी समय रिवॉर्ड्स पेज से अपनी सहमति वापस ले सकते हैं। इसके बाद आपके बचे हुए पॉइंट समाप्त हो जाएँगे।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी ${OFFICER_HI} को ${EMAIL} पर लिखें। आप भारतीय डेटा संरक्षण बोर्ड में भी शिकायत कर सकते हैं।`;

// --- Rewards: Member surveys (NTC-007, draft) --------------------------------
const SURVEYS_EN = `Member surveys notice

${LEGAL_NAME} uses your name, email address and feedback comments for Member surveys. Our survey partner, Pratibimb Surveys, collects your answers. We keep them for 1 year after the survey.

You can withdraw your consent at any time from the Rewards page.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

// --- Seller Hub: Seller verification (NTC-008) ------------------------------
const SELLER_KYC_EN = `Seller verification notice

${LEGAL_NAME} uses your name, PAN number, GSTIN and bank account number for Seller verification. Our verification partner, Pehchaan Verify, checks your PAN and GST registration. We keep these details for 8 years after the seller account closes, as tax law requires.

You can withdraw your consent at any time from Seller settings. We will then close your seller account.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

// --- Seller Hub: Seller payouts (NTC-009) ------------------------------------
const SELLER_PAYOUTS_EN = `Seller payouts notice

${LEGAL_NAME} uses your name, bank account number and IFSC code for Seller payouts. Our banking partner, Kosh Payouts, makes the transfers. We keep payout records for 8 years after the payout, as tax law requires.

You can withdraw your consent at any time from Seller settings. We will then stop payouts until you add a new account.

For any grievance, write to our Grievance Officer, ${OFFICER}, at ${EMAIL}. You can also complain to the Data Protection Board of India.`;

// A machine translation that a reviewer has accepted.
function translated(daysAgo) {
  return { status: 'approved', translated_days_ago: daysAgo, translated_by: 'sarvam', edited_by_human: false, approved_by: 'machine' };
}

export const NOTICES = [
  {
    id: 'notice-signup', application_id: APP_STORE, code: 'NTC-001', purpose_key: 'account_signup',
    title: 'Account sign-up notice', status: 'published', version: 2,
    body_by_language: { en: SIGNUP_EN, hi: SIGNUP_HI, bn: SIGNUP_BN },
    translation_languages: ['en', 'hi', 'bn'],
    translations: { hi: translated(95), bn: translated(95) },
    approval: { status: 'approved', requested_by: 'user-rohan', requested_days_ago: 96, approved_by: 'user-aparna', approved_days_ago: 95, self_approved: false },
    published_days_ago: 95, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en', 'hi', 'bn'], generated: null
  },
  {
    // Story 4.
    id: 'notice-delivery', application_id: APP_STORE, code: 'NTC-002', purpose_key: 'order_delivery',
    title: 'Order delivery notice', status: 'published', version: 1,
    body_by_language: { en: DELIVERY_EN, hi: DELIVERY_HI, bn: DELIVERY_BN },
    translation_languages: ['en', 'hi', 'bn'],
    translations: { hi: translated(41), bn: translated(41) },
    approval: { status: 'approved', requested_by: 'user-rohan', requested_days_ago: 41, approved_by: 'user-aparna', approved_days_ago: 40, self_approved: false },
    published_days_ago: 40, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en', 'hi', 'bn'],
    generated: {
      by: 'ai', model: 'demo-notice-writer', translated_by: 'sarvam', generated_days_ago: 44,
      original: {
        title: 'Order delivery notice',
        body_by_language: {
          en: `${DELIVERY_EN} ${DELIVERY_BOARD_EN}`,
          hi: `${DELIVERY_HI} ${DELIVERY_BOARD_HI}`,
          bn: `${DELIVERY_BN} ${DELIVERY_BOARD_BN}`
        }
      }
    }
  },
  {
    id: 'notice-payments', application_id: APP_STORE, code: 'NTC-003', purpose_key: 'payments',
    title: 'Payment processing notice', status: 'published', version: 1,
    body_by_language: { en: PAYMENTS_EN, hi: PAYMENTS_HI, bn: PAYMENTS_BN },
    translation_languages: ['en', 'hi', 'bn'],
    translations: { hi: translated(70), bn: translated(70) },
    approval: { status: 'approved', requested_by: 'user-rohan', requested_days_ago: 71, approved_by: 'user-meera', approved_days_ago: 70, self_approved: false },
    published_days_ago: 70, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en', 'hi', 'bn'], generated: null
  },
  {
    id: 'notice-recommendations', application_id: APP_STORE, code: 'NTC-004', purpose_key: 'recommendations',
    title: 'Personalised recommendations notice', status: 'draft', version: 0,
    body_by_language: { en: RECOMMENDATIONS_EN, hi: RECOMMENDATIONS_HI },
    translation_languages: ['en', 'hi'],
    translations: { hi: translated(3) },
    approval: { status: 'pending', requested_by: 'user-rohan', requested_days_ago: 2, approved_by: null, approved_days_ago: null, self_approved: false },
    published_days_ago: null, has_unpublished_changes: true, legacy_notified: false,
    listen_languages: ['en', 'hi'], generated: null
  },
  {
    id: 'notice-support', application_id: APP_STORE, code: 'NTC-005', purpose_key: 'customer_support',
    title: 'Customer support notice', status: 'draft', version: 0,
    body_by_language: { en: SUPPORT_EN },
    translation_languages: ['en'],
    translations: {},
    approval: { status: 'none', requested_by: null, requested_days_ago: null, approved_by: null, approved_days_ago: null, self_approved: false },
    published_days_ago: null, has_unpublished_changes: true, legacy_notified: false,
    listen_languages: ['en'], generated: null
  },
  {
    id: 'notice-loyalty', application_id: APP_REWARDS, code: 'NTC-006', purpose_key: 'loyalty_points',
    title: 'Loyalty points notice', status: 'published', version: 1,
    body_by_language: { en: LOYALTY_EN, hi: LOYALTY_HI },
    translation_languages: ['en', 'hi'],
    translations: { hi: translated(140) },
    approval: { status: 'approved', requested_by: 'user-farhan', requested_days_ago: 141, approved_by: 'user-aparna', approved_days_ago: 140, self_approved: false },
    published_days_ago: 140, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en', 'hi'], generated: null
  },
  {
    id: 'notice-surveys', application_id: APP_REWARDS, code: 'NTC-007', purpose_key: 'member_surveys',
    title: 'Member surveys notice', status: 'draft', version: 0,
    body_by_language: { en: SURVEYS_EN },
    translation_languages: ['en'],
    translations: {},
    approval: { status: 'none', requested_by: null, requested_days_ago: null, approved_by: null, approved_days_ago: null, self_approved: false },
    published_days_ago: null, has_unpublished_changes: true, legacy_notified: false,
    listen_languages: ['en'], generated: null
  },
  {
    id: 'notice-seller-kyc', application_id: APP_SELLER, code: 'NTC-008', purpose_key: 'seller_verification',
    title: 'Seller verification notice', status: 'published', version: 1,
    body_by_language: { en: SELLER_KYC_EN },
    translation_languages: ['en'],
    translations: {},
    approval: { status: 'approved', requested_by: 'user-revathi', requested_days_ago: 81, approved_by: 'user-meera', approved_days_ago: 80, self_approved: false },
    published_days_ago: 80, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en'], generated: null
  },
  {
    id: 'notice-seller-payouts', application_id: APP_SELLER, code: 'NTC-009', purpose_key: 'seller_payouts',
    title: 'Seller payouts notice', status: 'published', version: 1,
    body_by_language: { en: SELLER_PAYOUTS_EN },
    translation_languages: ['en'],
    translations: {},
    approval: { status: 'approved', requested_by: 'user-revathi', requested_days_ago: 79, approved_by: 'user-meera', approved_days_ago: 78, self_approved: false },
    published_days_ago: 78, has_unpublished_changes: false, legacy_notified: true,
    listen_languages: ['en'], generated: null
  }
];

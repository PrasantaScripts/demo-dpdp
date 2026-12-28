// Data principal requests (DSARs). The 90-day answer window starts on the day
// a request is received, so "due in" and "overdue by" follow from `received`.
//
//   received            days ago
//   status              'new' | 'in_progress' | 'overdue' | 'responded' | 'rejected'
//   step                0–4 on the desk's step rail (Received … Responded)
//   responded_days_ago  for answered requests
//   message             what the person asked for, in their own words and language
//   message_en          the same in English, for requests in another language
//   draft               the assisted reply, in the requester's language
//
// "Data located" is not stored here: the desk works it out from the RoPA
// register of the request's application (pages/dsarPage.js).
import { COMPANY } from '../config.js';
import { APP_STORE, APP_REWARDS, APP_SELLER, ORGANIZATION } from './company.js';

export const ANSWER_WINDOW_DAYS = 90;

const LEGAL_NAME = COMPANY.legalName;
const OFFICER = ORGANIZATION.grievance_contact.name;
const EMAIL = ORGANIZATION.grievance_contact.email;

// Story 2: overdue — the desk shows where her data is and a draft reply.
const SHRUTI_DRAFT = `Dear Shruti Deshpande,

Thank you for your request. Under Section 11 of the DPDP Act, here is a summary of the personal data ${COMPANY.shortName} holds about you.

• Account: your name, email address and phone number.
• Orders: your shipping address, phone number and purchase history.
• Payments: your name and billing address. Card details are held by our payment gateway, Tijori Payments.
• Marketing: your name, phone number and purchase history were shared with Sandesa Reach for festive sale messages.
• Support: your name, email address and the tickets you raised.

We share this data with Gatishil Couriers, Tijori Payments, Sandesa Reach and Sahayak Helpdesk. We are sorry that this reply is late.

${OFFICER}
Grievance Officer, ${LEGAL_NAME}`;

// Story 2: due in 2 days — a Hindi voice request.
const RAMESH_TRANSCRIPTION = 'नमस्ते, मेरा नाम रमेश यादव है। मैंने आपकी वेबसाइट से कई बार सामान मँगवाया है। मुझे जानना है कि आपके पास मेरी कौन-सी जानकारी है और आप उसे किन कंपनियों के साथ साझा करते हैं। कृपया इसका जवाब हिंदी में दें। धन्यवाद।';

const RAMESH_DRAFT = `प्रिय रमेश यादव जी,

आपके अनुरोध के लिए धन्यवाद। डीपीडीपी अधिनियम की धारा 11 के अंतर्गत, ${COMPANY.shortName} के पास आपकी जो व्यक्तिगत जानकारी है, उसका सारांश नीचे दिया गया है।

• खाता: आपका नाम, ईमेल पता और फ़ोन नंबर।
• ऑर्डर: आपका शिपिंग पता, फ़ोन नंबर और खरीद इतिहास।
• भुगतान: आपका नाम और बिलिंग पता। कार्ड का विवरण हमारा पेमेंट गेटवे Tijori Payments रखता है।
• मार्केटिंग: त्योहारी सेल के संदेशों के लिए आपका नाम, फ़ोन नंबर और खरीद इतिहास Sandesa Reach के साथ साझा किया गया।

हम यह जानकारी Gatishil Couriers, Tijori Payments और Sandesa Reach के साथ साझा करते हैं।

अपर्णा कुलकर्णी
शिकायत अधिकारी, ${LEGAL_NAME}`;

// Story 2: due in 6 days — a Bengali correction request.
const SOURAV_DRAFT = `প্রিয় সৌরভ,

আপনার অনুরোধের জন্য ধন্যবাদ। আপনার অ্যাকাউন্টের ডেলিভারি ঠিকানা আমরা নতুন ঠিকানায় সংশোধন করেছি। এখন থেকে সব অর্ডার নতুন ঠিকানায় পাঠানো হবে, এবং আমাদের কুরিয়ার সংস্থা Gatishil Couriers-কেও এই সংশোধনের কথা জানানো হয়েছে।

কোনো প্রশ্ন থাকলে ${EMAIL} ঠিকানায় লিখুন।

অপর্ণা কুলকার্নি
অভিযোগ আধিকারিক, ${LEGAL_NAME}`;

const IMRAN_DRAFT = `Dear Imran Qureshi,

We have erased your account and the personal data linked to it, and asked Sandesa Reach and Sahayak Helpdesk to do the same.

We must keep your order and payment records for 8 years after each order, as tax law requires. We use them for nothing else.

${OFFICER}
Grievance Officer, ${LEGAL_NAME}`;

const NEHA_DRAFT = `Dear Neha Joshi,

Here is the summary of the personal data we hold about you, as you asked. It lists your account, order and payment details, and the companies we share them with.

${OFFICER}
Grievance Officer, ${LEGAL_NAME}`;

const ANJALI_DRAFT = `Dear Anjali Pillai,

We have registered your nominee. They can exercise your rights under the DPDP Act if you are unable to.

${OFFICER}
Grievance Officer, ${LEGAL_NAME}`;

const ARJUN_DRAFT = `Dear Arjun Nair,

We have closed your Rewards membership and erased your points history. Your shopping account is not affected.

${OFFICER}
Grievance Officer, ${LEGAL_NAME}`;

export const REQUESTS = [
  {
    record_id: 'dsar-118', code: 'DSAR-2026-118', application_id: APP_STORE,
    principal_name: 'Shruti Deshpande', principal_email: 'sh•••@example.com',
    type: 'Access', language: 'en', source: 'web_form', channel_label: '',
    audio: false, transcription: null, purposes: ['account_signup', 'order_delivery', 'festive_offers'],
    received: 94, status: 'overdue', step: 3, responded_days_ago: null,
    message: 'I have shopped with you for a few years. Please send me a copy of all the personal data you hold about me, and tell me which companies you have shared it with. I keep getting festive sale messages and want to know who has my phone number.',
    note: 'Identity verified by a one-time code on the registered phone. Waiting for the support vendor\'s export.',
    draft: SHRUTI_DRAFT
  },
  {
    record_id: 'dsar-127', code: 'DSAR-2026-127', application_id: APP_STORE,
    principal_name: 'Ramesh Yadav', principal_email: null,
    type: 'Access', language: 'hi', source: 'voice', channel_label: '',
    audio: true, transcription: RAMESH_TRANSCRIPTION, purposes: ['account_signup', 'order_delivery'],
    received: 88, status: 'new', step: 1, responded_days_ago: null,
    message_en: 'I have ordered from your website several times. I want to know what information you hold about me and which companies you share it with. Please reply in Hindi.',
    note: '', draft: RAMESH_DRAFT
  },
  {
    record_id: 'dsar-129', code: 'DSAR-2026-129', application_id: APP_STORE,
    principal_name: 'Sourav Banerjee', principal_email: 'so•••@example.com',
    type: 'Correction', language: 'bn', source: 'email', channel_label: '',
    audio: false, transcription: null, purposes: ['order_delivery'],
    received: 84, status: 'in_progress', step: 3, responded_days_ago: null,
    message: 'আমি নতুন ফ্ল্যাটে চলে এসেছি, কিন্তু আমার অ্যাকাউন্টে এখনও পুরোনো ঠিকানা আছে। দয়া করে ডেলিভারি ঠিকানা বদলে নতুন ঠিকানা দিন এবং কুরিয়ার সংস্থাকেও জানান।',
    message_en: 'I have moved to a new flat, but my account still has the old address. Please change the delivery address to the new one and tell the courier company too.',
    note: 'Asks to change the delivery address on his account to his new flat.', draft: SOURAV_DRAFT
  },
  {
    record_id: 'dsar-138', code: 'DSAR-2026-138', application_id: APP_STORE,
    principal_name: 'Imran Qureshi', principal_email: 'im•••@example.com',
    type: 'Erasure', language: 'en', source: 'web_form', channel_label: '',
    audio: false, transcription: null, purposes: ['account_signup', 'festive_offers'],
    received: 35, status: 'in_progress', step: 3, responded_days_ago: null,
    message: 'I no longer use my account. Please delete it along with all my personal data, and stop sending me offers. Ask any company you shared my details with to delete them as well.',
    note: '', draft: IMRAN_DRAFT
  },
  {
    record_id: 'dsar-141', code: 'DSAR-2026-141', application_id: APP_STORE,
    principal_name: 'Kavita Reddy', principal_email: 'ka•••@example.com',
    type: 'Access', language: 'en', source: 'in_app', channel_label: '',
    audio: false, transcription: null, purposes: ['account_signup'],
    received: 20, status: 'new', step: 1, responded_days_ago: null,
    message: 'Please tell me what personal data is linked to my account and what you use it for. I would like the summary by email.',
    note: '', draft: null
  },
  {
    record_id: 'dsar-109', code: 'DSAR-2026-109', application_id: APP_STORE,
    principal_name: 'Neha Joshi', principal_email: 'ne•••@example.com',
    type: 'Access', language: 'en', source: 'email', channel_label: '',
    audio: false, transcription: null, purposes: ['account_signup'],
    received: 75, status: 'responded', step: 4, responded_days_ago: 40,
    message: 'I would like a summary of the personal data you hold about me: my account, my orders and my payments. Please also name the companies that receive it.',
    note: '', draft: NEHA_DRAFT
  },
  {
    record_id: 'dsar-112', code: 'DSAR-2026-112', application_id: APP_STORE,
    principal_name: 'Anjali Pillai', principal_email: 'an•••@example.com',
    type: 'Nomination', language: 'en', source: 'web_form', channel_label: '',
    audio: false, transcription: null, purposes: ['account_signup'],
    received: 50, status: 'responded', step: 4, responded_days_ago: 25,
    message: 'I want to nominate my sister to use my data rights for this account if I die or am unable to act for myself. Please confirm once she is registered.',
    note: '', draft: ANJALI_DRAFT
  },
  {
    record_id: 'dsar-104', code: 'DSAR-2026-104', application_id: APP_STORE,
    principal_name: 'Nikhil Bhatt', principal_email: null,
    type: 'Erasure', language: 'en', source: 'admin', channel_label: '',
    audio: false, transcription: null, purposes: [],
    received: 60, status: 'rejected', step: 4, responded_days_ago: 52,
    message: 'Please delete the account linked to my phone number and all the order details saved with it.',
    note: 'Could not verify identity: the phone number on the request is not on any account.', draft: null
  },
  {
    record_id: 'dsar-133', code: 'DSAR-2026-133', application_id: APP_REWARDS,
    principal_name: 'Arjun Nair', principal_email: 'ar•••@example.com',
    type: 'Erasure', language: 'en', source: 'in_app', channel_label: '',
    audio: false, transcription: null, purposes: ['loyalty_points'],
    received: 50, status: 'in_progress', step: 3, responded_days_ago: null,
    message: `I am leaving ${COMPANY.shortName} Rewards. Please close my membership and erase my points history. I want to keep my shopping account.`,
    note: '', draft: ARJUN_DRAFT
  },
  {
    record_id: 'dsar-135', code: 'DSAR-2026-135', application_id: APP_SELLER,
    principal_name: 'Pooja Agarwal', principal_email: 'po•••@example.com',
    type: 'Access', language: 'en', source: 'email', channel_label: '',
    audio: false, transcription: null, purposes: ['seller_verification'],
    received: 30, status: 'new', step: 1, responded_days_ago: null,
    message: 'Please send me a copy of the KYC documents and business details you hold for my seller account, and tell me who has checked them.',
    note: '', draft: null
  }
];

// The desk's own wording (the app's standard text, not client data).
export const DSAR_DESK_TEXT = {
  workflow_hint: 'Every request runs the assisted workflow: verify → locate via lineage graph → draft → respond.',
  window: 'Data Principal requests · Rule 13 window: 90 days',
  steps: ['Received', 'Verify identity', 'Locate data', 'Draft response', 'Responded']
};

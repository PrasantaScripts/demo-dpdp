// The breach notification letter shown on Monitor, in English, Hindi and
// Bengali. Text in {braces} is filled in when a real breach is reported.
import { COMPANY } from '../config.js';
import { ORGANIZATION } from './company.js';

const LEGAL_NAME = COMPANY.legalName;
const SHORT_NAME = COMPANY.shortName;
const EMAIL = ORGANIZATION.grievance_contact.email;
const OFFICER = ORGANIZATION.grievance_contact.name;

export const BREACH_TEMPLATES = {
  en: {
    title: 'Breach notification letter — principal (English)',
    body: `Subject: A security incident involving your personal data

Dear {Name},

On {date}, we found that {what happened}. The personal data involved was {data items}.

What we have done: we stopped the cause, informed the Data Protection Board of India, and are reviewing our safeguards.

What you can do: be careful with calls or messages that ask for your password or one-time codes. ${SHORT_NAME} will never ask for them.

If you have questions, contact our Grievance Officer, ${OFFICER}, at ${EMAIL}.

${LEGAL_NAME}`
  },
  hi: {
    title: 'उल्लंघन सूचना पत्र — डेटा प्रिंसिपल (हिन्दी)',
    body: `विषय: आपके व्यक्तिगत डेटा से जुड़ी एक सुरक्षा घटना

प्रिय {नाम},

{तारीख} को हमें पता चला कि {क्या हुआ}। इसमें शामिल व्यक्तिगत डेटा था: {डेटा का विवरण}।

हमने क्या किया है: हमने कारण को रोक दिया है, भारतीय डेटा संरक्षण बोर्ड को सूचित किया है, और अपने सुरक्षा उपायों की समीक्षा कर रहे हैं।

आप क्या कर सकते हैं: पासवर्ड या ओटीपी माँगने वाले कॉल या संदेशों से सावधान रहें। ${SHORT_NAME} आपसे ये कभी नहीं माँगेगा।

किसी भी प्रश्न के लिए हमारी शिकायत अधिकारी अपर्णा कुलकर्णी से ${EMAIL} पर संपर्क करें।

${LEGAL_NAME}`
  },
  bn: {
    title: 'লঙ্ঘন বিজ্ঞপ্তি পত্র — ডেটা প্রিন্সিপাল (বাংলা)',
    body: `বিষয়: আপনার ব্যক্তিগত ডেটা সংক্রান্ত একটি নিরাপত্তা ঘটনা

প্রিয় {নাম},

{তারিখ}-এ আমরা জানতে পারি যে {কী ঘটেছে}। এতে জড়িত ব্যক্তিগত ডেটা ছিল: {ডেটার বিবরণ}।

আমরা যা করেছি: আমরা কারণটি বন্ধ করেছি, ভারতের ডেটা সুরক্ষা বোর্ডকে জানিয়েছি, এবং আমাদের সুরক্ষা ব্যবস্থা পর্যালোচনা করছি।

আপনি যা করতে পারেন: পাসওয়ার্ড বা ওটিপি চাওয়া কল বা বার্তা থেকে সতর্ক থাকুন। ${SHORT_NAME} কখনও এগুলি চাইবে না।

কোনো প্রশ্ন থাকলে আমাদের অভিযোগ আধিকারিক অপর্ণা কুলকার্নির সঙ্গে ${EMAIL} ঠিকানায় যোগাযোগ করুন।

${LEGAL_NAME}`
  }
};

// Page wording that is the app's own standard text (not client data).
export const PAGE_TEXT = {
  vendorsCrumb: 'Third-party recipients & processing contracts · S.8(2)',
  vendorsIntro: 'Every third party the lineage graph sees receiving personal data, with its contract posture under S.8(2).',
  noticesCrumb: 'Consent-notice coverage & quality · S.5(1) · S.5(2) · S.5(3)',
  noticesIntro: 'Notice coverage and design quality under S.5(1) elements, S.5(2) legacy consent, and S.5(3) languages.',
  ropaCrumb: 'S.8 · S.10 · Rule 13 — built from the lineage graph',
  rcaCrumb: 'Breach & violation analysis on the lineage graph',
  consentCrumb: 'Design & publish consent screens · S.6 affirmative action · S.5(1) notice link',
  consentIntro: 'Design capture widgets — a consent banner and its preference center, opened by the launcher — with purpose-level toggles, branding and language variants, then publish to the consuming application. Data-item menus are resolved from each activity\'s RoPA record.'
};

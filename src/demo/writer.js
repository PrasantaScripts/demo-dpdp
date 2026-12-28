// Stand-ins for the AI notice writer and the translation service.
//
// Writing: notices are written from a plain template that names the
// purpose's data, the purpose, its retention, withdrawal, the grievance
// contact and the Data Protection Board, so they pass the notice checks.
//
// Translating: the demo has no translation service. It carries hand-written
// Hindi and Bengali for every prepared text and looks paragraphs up in that
// list. A text it has no translation for is reported as not translated, with
// a message saying so, rather than showing made-up text.
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { COMPANY } from './config.js';
import { NOTICES } from './data/notices.js';
import { CONSENT_SCREENS } from './data/consentScreens.js';
import { ORGANIZATION } from './data/company.js';

export const NO_SAMPLE_TRANSLATION = 'The demo has sample translations for Hindi and Bengali of the prepared texts only.';

// --- Writing a notice ------------------------------------------------------

function joinWithAnd(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** "name, phone number and purchase history" */
function dataItemList(piiTypes) {
  return joinWithAnd(piiTypes.map((item) => {
    const label = formatIdentifierLabel(item);
    // Keep acronyms ("PAN number"), lower-case everything else.
    return /^[A-Z]{2,}\b/.test(label) ? label : label.toLowerCase();
  }));
}

function retentionSentence(retention) {
  if (!retention) return 'We keep this data only as long as the purpose needs it.';
  return /^until\b/i.test(retention) ? `We keep this data ${retention}.` : `We keep this data for ${retention}.`;
}

/**
 * The English notice the demo's "AI writer" produces for a purpose.
 * @param {{ title: string, pii_types: string[], retention_text: string, ropa_activity?: string }} purpose
 */
export function writeNoticeBody(purpose, organization = ORGANIZATION) {
  const contact = organization.grievance_contact;
  const activity = purpose.ropa_activity ? ` What we do with it: ${purpose.ropa_activity}.` : '';
  return `${purpose.title} notice

${COMPANY.legalName} uses your ${dataItemList(purpose.pii_types)} for ${purpose.title}.${activity} ${retentionSentence(purpose.retention_text)}

You can withdraw your consent at any time, as easily as you gave it.

For any grievance, write to our Grievance Officer, ${contact.name}, at ${contact.email}. If you are not satisfied with our reply, you can complain to the Data Protection Board of India.`;
}

// Hand-written Hindi and Bengali of the notice the writer produces for
// "Festive offers" (story 1), so a new notice for it can be translated.
const FESTIVE_NOTICE = {
  hi: `त्योहारी ऑफ़र सूचना

${COMPANY.legalName} त्योहारी ऑफ़र के लिए आपका नाम, फ़ोन नंबर, ईमेल पता और खरीद इतिहास उपयोग करता है। हम इनका उपयोग SMS, WhatsApp और ईमेल से सेल की सूचनाएँ भेजने के लिए करते हैं। हम यह डेटा तब तक रखते हैं जब तक आप सहमति वापस नहीं लेते।

आप किसी भी समय अपनी सहमति वापस ले सकते हैं, उतनी ही आसानी से जितनी आसानी से आपने दी थी।

किसी भी शिकायत के लिए हमारी शिकायत अधिकारी अपर्णा कुलकर्णी को ${ORGANIZATION.grievance_contact.email} पर लिखें। यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।`,
  bn: `উৎসবের অফার বিজ্ঞপ্তি

${COMPANY.legalName} উৎসবের অফারের জন্য আপনার নাম, ফোন নম্বর, ইমেল ঠিকানা এবং কেনাকাটার ইতিহাস ব্যবহার করে। SMS, WhatsApp এবং ইমেলে সেলের খবর পাঠাতে আমরা এগুলি ব্যবহার করি। আপনি সম্মতি প্রত্যাহার না করা পর্যন্ত আমরা এই ডেটা রাখি।

আপনি যে কোনো সময় আপনার সম্মতি প্রত্যাহার করতে পারেন, ঠিক যতটা সহজে আপনি তা দিয়েছিলেন।

যে কোনো অভিযোগের জন্য আমাদের অভিযোগ আধিকারিক অপর্ণা কুলকার্নিকে ${ORGANIZATION.grievance_contact.email} ঠিকানায় লিখুন। আমাদের উত্তরে সন্তুষ্ট না হলে আপনি ভারতের ডেটা সুরক্ষা বোর্ডে অভিযোগ জানাতে পারেন।`
};

const FESTIVE_PURPOSE = {
  title: 'Festive offers',
  pii_types: ['Name', 'PhoneNumber', 'EmailAddress', 'PurchaseHistory'],
  retention_text: 'until you withdraw consent',
  ropa_activity: 'Sends sale alerts by SMS, WhatsApp and email'
};

// --- The paragraph dictionary ----------------------------------------------

function paragraphsOf(text) {
  return String(text || '').split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

// English paragraph → { hi, bn }
const PARAGRAPHS = new Map();

function learnPair(englishText, language, translatedText) {
  const english = paragraphsOf(englishText);
  const translated = paragraphsOf(translatedText);
  if (english.length !== translated.length) return;
  for (let index = 0; index < english.length; index += 1) {
    if (!PARAGRAPHS.has(english[index])) PARAGRAPHS.set(english[index], {});
    PARAGRAPHS.get(english[index])[language] = translated[index];
  }
}

for (const notice of NOTICES) {
  for (const language of ['hi', 'bn']) {
    if (notice.body_by_language[language]) learnPair(notice.body_by_language.en, language, notice.body_by_language[language]);
    const original = notice.generated?.original?.body_by_language;
    if (original && original[language]) learnPair(original.en, language, original[language]);
  }
}
const festiveEnglish = writeNoticeBody(FESTIVE_PURPOSE);
learnPair(festiveEnglish, 'hi', FESTIVE_NOTICE.hi);
learnPair(festiveEnglish, 'bn', FESTIVE_NOTICE.bn);

/** A notice body in Hindi or Bengali, or null when the demo has no translation. */
export function translateNoticeBody(englishText, language) {
  const parts = [];
  for (const paragraph of paragraphsOf(englishText)) {
    const known = PARAGRAPHS.get(paragraph);
    if (!known || !known[language]) return null;
    parts.push(known[language]);
  }
  return parts.length ? parts.join('\n\n') : null;
}

// --- Short phrases on consent screens ---------------------------------------

// English phrase → { hi, bn }: purpose titles, descriptions, retention and
// screen names. Learnt from the prepared screens, plus the Store purposes no
// screen uses yet.
const PHRASES = new Map();

function learnPhrase(english, translations) {
  if (!english) return;
  if (!PHRASES.has(english)) PHRASES.set(english, {});
  Object.assign(PHRASES.get(english), translations);
}

for (const screen of CONSENT_SCREENS) {
  learnPhrase(screen.name.en, { hi: screen.name.hi, bn: screen.name.bn });
  for (const block of screen.blocks) {
    for (const field of ['title', 'activity', 'retention_text']) {
      learnPhrase(block.en[field], { hi: block.hi?.[field], bn: block.bn?.[field] });
    }
  }
}

learnPhrase('Festive offers opt-in', { hi: 'त्योहारी ऑफ़र के लिए सहमति', bn: 'উৎসবের অফারের জন্য সম্মতি' });
learnPhrase('Festive offers', { hi: 'त्योहारी ऑफ़र', bn: 'উৎসবের অফার' });
learnPhrase('Sends sale alerts by SMS, WhatsApp and email', { hi: 'SMS, WhatsApp और ईमेल से सेल की सूचनाएँ भेजता है', bn: 'SMS, WhatsApp এবং ইমেলে সেলের খবর পাঠায়' });
learnPhrase('until you withdraw consent', { hi: 'जब तक आप सहमति वापस नहीं लेते', bn: 'আপনি সম্মতি প্রত্যাহার না করা পর্যন্ত' });
learnPhrase('Personalised recommendations', { hi: 'व्यक्तिगत सुझाव', bn: 'ব্যক্তিগত সুপারিশ' });
learnPhrase('Suggests products based on what you view and buy', { hi: 'आप जो देखते और खरीदते हैं, उसके आधार पर उत्पाद सुझाता है', bn: 'আপনি যা দেখেন ও কেনেন তার ভিত্তিতে পণ্য সুপারিশ করে' });
learnPhrase('12 months after your last visit', { hi: 'आपकी अंतिम विज़िट के 12 महीने बाद तक', bn: 'আপনার শেষ ভিজিটের পর ১২ মাস পর্যন্ত' });
learnPhrase('Customer support', { hi: 'ग्राहक सहायता', bn: 'গ্রাহক সহায়তা' });
learnPhrase('Answers your questions and complaints about orders', { hi: 'ऑर्डर से जुड़े आपके प्रश्नों और शिकायतों का उत्तर देता है', bn: 'অর্ডার সংক্রান্ত আপনার প্রশ্ন ও অভিযোগের উত্তর দেয়' });
learnPhrase('2 years after the ticket is closed', { hi: 'टिकट बंद होने के 2 वर्ष बाद तक', bn: 'টিকিট বন্ধ হওয়ার পর ২ বছর পর্যন্ত' });

/** A short phrase in Hindi or Bengali, or null. Empty text stays empty. */
export function translatePhrase(english, language) {
  if (!english) return '';
  const known = PHRASES.get(String(english).trim());
  return known && known[language] ? known[language] : null;
}

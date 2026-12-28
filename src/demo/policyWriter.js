// Stand-in for the AI that drafts policy documents, and for their
// translation. Each text is put together from the application's own purposes,
// uses without consent, vendors and cookies, in English, Hindi or Bengali.
//
// Translating works line by line: a line the writer knows (also with its
// [[BLANKS]] filled in) has a hand-written Hindi and Bengali. After a free
// edit there is none, and the demo says so instead of making text up.
import { PII_WORDS, spacedLabel } from '@/lib/piiWords.js';
import { COMPANY } from './config.js';
import { ORGANIZATION, APP_STORE } from './data/company.js';
import { translatePhrase } from './writer.js';

const EMAIL = ORGANIZATION.grievance_contact.email;

const WORDS = {
  en: {
    privacy: 'Privacy policy',
    privacyIntro: (app) => `${COMPANY.legalName} decides why and how your personal data is used in ${app}. This policy explains what we collect, why, how long we keep it, and what you can do about it.`,
    collect: 'What we collect and why',
    purpose: (title, items, activity, retention) => `${title}: ${items}. ${activity}. ${/^until\b/i.test(retention) ? 'Kept' : 'Kept for'} ${retention}.`,
    uses: 'Uses that need no consent',
    use: (title, note, clause) => `${title}: ${note}. Allowed by Section ${clause} of the DPDP Act.`,
    recipients: 'Who receives your data',
    recipientsIntro: 'These companies receive data so that we can provide the services above:',
    withdraw: 'How to withdraw your consent',
    withdrawText: 'You can withdraw your consent at any time, as easily as you gave it.',
    launcher: 'Press the round button in the corner of any page to open your preferences.',
    rights: 'Your rights',
    rightsList: [
      'Ask for a summary of your personal data and of who received it',
      'Ask us to correct, complete, update or erase your data',
      'Name a person who can use these rights if you die or cannot act for yourself'
    ],
    questions: 'Questions and complaints',
    contact: `Write to our Grievance Officer, ${ORGANIZATION.grievance_contact.name}, at ${EMAIL}. If you are not satisfied with our reply, you can complain to the Data Protection Board of India.`,
    cookies: 'Cookie policy',
    cookiesIntro: (app) => `A cookie is a small file that a site saves on your device. These are the cookies and trackers ${app} uses.`,
    cookiesList: 'Cookies we use',
    cookie: (name, purpose, provider, duration) => `${name}: ${purpose}. Set by ${provider}. Lasts: ${duration}.`,
    control: 'How to control cookies',
    controlText: 'You can delete or block cookies in your browser settings. If you block the ones that keep you signed in, some pages will not work.',
    terms: 'Terms & conditions',
    termsIntro: (app) => `These terms apply when you use ${app}. By using it, you agree to them.`,
    account: 'Your account',
    accountText: 'You must be 18 or older to open an account. Keep your password private and tell us at once if someone else uses your account.',
    orders: 'Orders and payments',
    ordersText: 'Prices include taxes unless we say otherwise. An order is confirmed when we send you a confirmation message.',
    returns: 'Returns and refunds',
    returnsText: 'You can ask for a return within [[RETURN PERIOD IN DAYS]] days of delivery. Refunds reach you within [[REFUND PERIOD IN DAYS]] days after we receive the item.',
    changes: 'Changes to these terms',
    changesText: 'We tell you about a change at least [[NOTICE PERIOD IN DAYS]] days before it applies.',
    law: 'Law and courts',
    lawText: 'Indian law applies to these terms. Disputes go to the courts of [[CITY]].'
  },
  hi: {
    privacy: 'गोपनीयता नीति',
    privacyIntro: (app) => `${COMPANY.legalName} तय करता है कि ${app} में आपके व्यक्तिगत डेटा का उपयोग क्यों और कैसे होगा। यह नीति बताती है कि हम क्या एकत्र करते हैं, क्यों, कितने समय तक रखते हैं और आप क्या कर सकते हैं।`,
    collect: 'हम क्या एकत्र करते हैं और क्यों',
    purpose: (title, items, activity, retention) => `${title}: ${items}। ${activity}। रखने की अवधि: ${retention}।`,
    uses: 'उपयोग जिनके लिए सहमति आवश्यक नहीं',
    use: (title, note, clause) => `${title}: ${note}। डीपीडीपी अधिनियम की धारा ${clause} के अंतर्गत अनुमत।`,
    recipients: 'आपका डेटा किसे मिलता है',
    recipientsIntro: 'ऊपर बताई गई सेवाएँ देने के लिए इन कंपनियों को डेटा मिलता है:',
    withdraw: 'सहमति कैसे वापस लें',
    withdrawText: 'आप किसी भी समय अपनी सहमति वापस ले सकते हैं, उतनी ही आसानी से जितनी आसानी से आपने दी थी।',
    launcher: 'अपनी प्राथमिकताएँ खोलने के लिए किसी भी पेज के कोने में गोल बटन दबाएँ।',
    rights: 'आपके अधिकार',
    rightsList: [
      'अपने व्यक्तिगत डेटा का सारांश और वह किसे मिला, यह माँगना',
      'अपने डेटा को सुधारने, पूरा करने, अपडेट करने या मिटाने के लिए कहना',
      'किसी व्यक्ति को नामित करना जो आपकी मृत्यु या असमर्थता की स्थिति में इन अधिकारों का उपयोग कर सके'
    ],
    questions: 'प्रश्न और शिकायतें',
    contact: `हमारी शिकायत अधिकारी अपर्णा कुलकर्णी को ${EMAIL} पर लिखें। यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।`,
    cookies: 'कुकी नीति',
    cookiesIntro: (app) => `कुकी एक छोटी फ़ाइल है जिसे कोई साइट आपके डिवाइस पर सहेजती है। ${app} इन कुकीज़ और ट्रैकर का उपयोग करता है।`,
    cookiesList: 'हमारी कुकीज़',
    cookie: (name, purpose, provider, duration) => `${name}: ${purpose}। सेट करने वाला: ${provider}। अवधि: ${duration}।`,
    control: 'कुकीज़ को कैसे नियंत्रित करें',
    controlText: 'आप अपने ब्राउज़र की सेटिंग में कुकीज़ हटा या रोक सकते हैं। यदि आप साइन-इन बनाए रखने वाली कुकीज़ रोकते हैं, तो कुछ पेज काम नहीं करेंगे।',
    terms: 'नियम और शर्तें',
    termsIntro: (app) => `${app} का उपयोग करने पर ये शर्तें लागू होती हैं। इसका उपयोग करके आप इनसे सहमत होते हैं।`,
    account: 'आपका खाता',
    accountText: 'खाता खोलने के लिए आपकी आयु 18 वर्ष या अधिक होनी चाहिए। अपना पासवर्ड गोपनीय रखें और यदि कोई और आपके खाते का उपयोग करे तो हमें तुरंत बताएँ।',
    orders: 'ऑर्डर और भुगतान',
    ordersText: 'जब तक अलग से न बताया जाए, कीमतों में कर शामिल हैं। हमारा पुष्टि संदेश मिलने पर ऑर्डर पक्का माना जाता है।',
    returns: 'वापसी और रिफ़ंड',
    returnsText: 'आप डिलीवरी के [[RETURN PERIOD IN DAYS]] दिनों के भीतर वापसी का अनुरोध कर सकते हैं। सामान हमें मिलने के बाद [[REFUND PERIOD IN DAYS]] दिनों के भीतर रिफ़ंड आप तक पहुँचता है।',
    changes: 'इन शर्तों में बदलाव',
    changesText: 'कोई बदलाव लागू होने से कम से कम [[NOTICE PERIOD IN DAYS]] दिन पहले हम आपको बताते हैं।',
    law: 'कानून और न्यायालय',
    lawText: 'इन शर्तों पर भारतीय कानून लागू होता है। विवादों का निपटारा [[CITY]] के न्यायालयों में होगा।'
  },
  bn: {
    privacy: 'গোপনীয়তা নীতি',
    privacyIntro: (app) => `${app}-এ আপনার ব্যক্তিগত ডেটা কেন এবং কীভাবে ব্যবহার করা হবে তা ${COMPANY.legalName} ঠিক করে। আমরা কী সংগ্রহ করি, কেন, কতদিন রাখি এবং আপনি কী করতে পারেন, এই নীতিতে তা বলা আছে।`,
    collect: 'আমরা কী সংগ্রহ করি এবং কেন',
    purpose: (title, items, activity, retention) => `${title}: ${items}। ${activity}। রাখার সময়কাল: ${retention}।`,
    uses: 'যে ব্যবহারে সম্মতি লাগে না',
    use: (title, note, clause) => `${title}: ${note}। ডিপিডিপি আইনের ধারা ${clause} অনুযায়ী অনুমোদিত।`,
    recipients: 'আপনার ডেটা কারা পায়',
    recipientsIntro: 'উপরের পরিষেবাগুলি দেওয়ার জন্য এই সংস্থাগুলি ডেটা পায়:',
    withdraw: 'কীভাবে সম্মতি প্রত্যাহার করবেন',
    withdrawText: 'আপনি যে কোনো সময় আপনার সম্মতি প্রত্যাহার করতে পারেন, ঠিক যতটা সহজে আপনি তা দিয়েছিলেন।',
    launcher: 'আপনার পছন্দগুলি খুলতে যে কোনো পেজের কোণে গোল বোতামটি টিপুন।',
    rights: 'আপনার অধিকার',
    rightsList: [
      'আপনার ব্যক্তিগত ডেটার সারাংশ এবং কারা তা পেয়েছে তা জানতে চাওয়া',
      'আপনার ডেটা সংশোধন, সম্পূর্ণ, আপডেট বা মুছে ফেলতে বলা',
      'আপনার মৃত্যু বা অক্ষমতার ক্ষেত্রে এই অধিকারগুলি ব্যবহার করার জন্য কাউকে মনোনীত করা'
    ],
    questions: 'প্রশ্ন ও অভিযোগ',
    contact: `আমাদের অভিযোগ আধিকারিক অপর্ণা কুলকার্নিকে ${EMAIL} ঠিকানায় লিখুন। আমাদের উত্তরে সন্তুষ্ট না হলে আপনি ভারতের ডেটা সুরক্ষা বোর্ডে অভিযোগ জানাতে পারেন।`,
    cookies: 'কুকি নীতি',
    cookiesIntro: (app) => `কুকি হল একটি ছোট ফাইল যা কোনো সাইট আপনার ডিভাইসে রাখে। ${app} এই কুকি ও ট্র্যাকারগুলি ব্যবহার করে।`,
    cookiesList: 'আমাদের কুকিগুলি',
    cookie: (name, purpose, provider, duration) => `${name}: ${purpose}। সেট করে: ${provider}। মেয়াদ: ${duration}।`,
    control: 'কীভাবে কুকি নিয়ন্ত্রণ করবেন',
    controlText: 'আপনি আপনার ব্রাউজারের সেটিংসে কুকি মুছতে বা আটকাতে পারেন। যে কুকিগুলি আপনাকে সাইন-ইন রাখে সেগুলি আটকালে কিছু পেজ কাজ করবে না।',
    terms: 'নিয়ম ও শর্তাবলি',
    termsIntro: (app) => `${app} ব্যবহার করলে এই শর্তগুলি প্রযোজ্য। এটি ব্যবহার করে আপনি এগুলিতে সম্মত হচ্ছেন।`,
    account: 'আপনার অ্যাকাউন্ট',
    accountText: 'অ্যাকাউন্ট খুলতে আপনার বয়স ১৮ বছর বা তার বেশি হতে হবে। আপনার পাসওয়ার্ড গোপন রাখুন এবং অন্য কেউ আপনার অ্যাকাউন্ট ব্যবহার করলে সঙ্গে সঙ্গে আমাদের জানান।',
    orders: 'অর্ডার ও পেমেন্ট',
    ordersText: 'আলাদা করে না বলা হলে দামের মধ্যে কর ধরা আছে। আমরা নিশ্চিতকরণ বার্তা পাঠালে অর্ডার নিশ্চিত হয়।',
    returns: 'ফেরত ও রিফান্ড',
    returnsText: 'ডেলিভারির [[RETURN PERIOD IN DAYS]] দিনের মধ্যে আপনি ফেরতের অনুরোধ করতে পারেন। জিনিসটি আমরা পাওয়ার পর [[REFUND PERIOD IN DAYS]] দিনের মধ্যে রিফান্ড আপনার কাছে পৌঁছায়।',
    changes: 'এই শর্তাবলিতে পরিবর্তন',
    changesText: 'কোনো পরিবর্তন কার্যকর হওয়ার অন্তত [[NOTICE PERIOD IN DAYS]] দিন আগে আমরা আপনাকে জানাই।',
    law: 'আইন ও আদালত',
    lawText: 'এই শর্তাবলিতে ভারতীয় আইন প্রযোজ্য। বিরোধের নিষ্পত্তি [[CITY]]-এর আদালতে হবে।'
  }
};

/** A purpose title, note, cookie purpose …: as it is in English, looked up otherwise (null: no sample). */
function phrase(text, language) {
  return language === 'en' ? String(text || '') : translatePhrase(text, language);
}

// Items of the demo that the app's own word list does not have yet.
const MORE_ITEM_WORDS = {
  hi: { BillingAddress: 'बिलिंग पता', SupportTickets: 'सहायता टिकट', FeedbackComments: 'प्रतिक्रिया', ReferralSource: 'रेफ़रल स्रोत', IFSCCode: 'IFSC कोड' },
  bn: { BillingAddress: 'বিলিং ঠিকানা', SupportTickets: 'সহায়তা টিকিট', FeedbackComments: 'মতামত', ReferralSource: 'রেফারেলের উৎস', IFSCCode: 'IFSC কোড' }
};

function itemName(item, language) {
  if (language !== 'en') return PII_WORDS[language]?.[item] || MORE_ITEM_WORDS[language]?.[item] || spacedLabel(item);
  const label = spacedLabel(item);
  // Keep acronyms ("PAN number"), lower-case everything else.
  return label.split(' ').map((word) => (/^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase())).join(' ');
}

function itemNames(items, language) {
  return items.map((item) => itemName(item, language)).join(', ');
}

const list = (lines) => lines.map((line) => `- ${line}`).join('\n');

function privacyBlocks(facts, language) {
  const words = WORDS[language];
  const purposes = facts.purposes.map((purpose) => {
    const parts = [purpose.title, purpose.ropa_activity, purpose.retention_text].map((text) => phrase(text, language));
    return parts.includes(null) ? null : words.purpose(parts[0], itemNames(purpose.pii_types, language), parts[1], parts[2]);
  });
  const uses = facts.uses.map((use) => {
    const parts = [phrase(use.title, language), phrase(use.note, language)];
    return parts.includes(null) ? null : words.use(parts[0], parts[1], use.clause);
  });
  if (purposes.includes(null) || uses.includes(null)) return null;

  const blocks = [words.privacy, words.privacyIntro(facts.applicationName)];
  if (purposes.length) blocks.push(words.collect, list(purposes));
  if (uses.length) blocks.push(words.uses, list(uses));
  if (facts.recipients.length) blocks.push(words.recipients, words.recipientsIntro, list(facts.recipients));
  blocks.push(words.withdraw, words.withdrawText);
  if (facts.launcherShown) blocks.push(words.launcher);
  blocks.push(words.rights, list(words.rightsList), words.questions, words.contact);
  return blocks;
}

function cookieBlocks(facts, language) {
  const words = WORDS[language];
  const cookies = facts.cookieRows.map((row) => {
    const purpose = phrase(row.purpose, language);
    const duration = phrase(row.duration, language);
    return purpose === null || duration === null ? null : words.cookie(row.name, purpose, row.provider, duration);
  });
  if (cookies.includes(null)) return null;
  return [
    words.cookies, words.cookiesIntro(facts.applicationName), words.cookiesList, list(cookies),
    words.control, words.controlText, words.questions, words.contact
  ];
}

function termsBlocks(facts, language) {
  const words = WORDS[language];
  const blocks = [words.terms, words.termsIntro(facts.applicationName), words.account, words.accountText];
  if (facts.applicationId === APP_STORE) blocks.push(words.orders, words.ordersText, words.returns, words.returnsText);
  blocks.push(words.changes, words.changesText, words.law, words.lawText, words.questions, words.contact);
  return blocks;
}

const WRITERS = { privacy: privacyBlocks, cookies: cookieBlocks, terms: termsBlocks };

/**
 * The text of a document, or null when the demo cannot write it in `language`.
 * @param {'privacy'|'terms'|'cookies'} kind
 * @param {{ applicationId, applicationName, purposes, uses, recipients: string[], cookieRows, launcherShown: boolean }} facts
 */
export function writePolicyBody(kind, facts, language = 'en') {
  if (!WORDS[language]) return null;
  const blocks = WRITERS[kind](facts, language);
  return blocks ? blocks.join('\n\n') : null;
}

export function policyTitle(kind, language) {
  return WORDS[language] ? WORDS[language][kind] : null;
}

/** Puts values into a text's [[BLANKS]]. */
export function fillBlanks(text, values = {}) {
  return String(text).replace(/\[\[([^\]\n]+)\]\]/g, (blank, name) => values[name] ?? blank);
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One English line in the other language, with whatever stands in its blanks carried over. */
function translateLine(line, pairs) {
  for (const [english, translated] of pairs) {
    if (line === english) return translated;
    const names = [...english.matchAll(/\[\[([^\]\n]+)\]\]/g)].map((match) => match[1]);
    if (names.length === 0) continue;
    const pattern = english.split(/\[\[[^\]\n]+\]\]/).map(escapeRegExp).join('(.+?)');
    const match = new RegExp(`^${pattern}$`).exec(line);
    if (!match) continue;
    return fillBlanks(translated, Object.fromEntries(names.map((name, index) => [name, match[index + 1]])));
  }
  return null;
}

/** `englishBody` in Hindi or Bengali, or null when a line has no sample translation. */
export function translatePolicyBody(kind, facts, englishBody, language) {
  const english = writePolicyBody(kind, facts, 'en');
  const translated = writePolicyBody(kind, facts, language);
  if (!translated) return null;
  const englishLines = english.split('\n');
  const translatedLines = translated.split('\n');
  const pairs = englishLines.map((line, index) => [line, translatedLines[index]]);
  const result = [];
  for (const rawLine of String(englishBody || '').replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trim();
    const known = line === '' ? '' : translateLine(line, pairs);
    if (known === null) return null;
    result.push(known);
  }
  return result.join('\n');
}

// Notice design checks — DPDP Act Sections 5 and 6 (docs/design-lint.md).
//
// Deterministic: plain rules on the saved notice and its purpose, no AI and
// no guessing — the same notice always gets the same result. The server runs
// them before Request approval and before Publish; the Notices page runs the
// same file live, so the page and the server can never disagree.
//
//   block — the Act requires it: Request approval and Publish are refused
//   warn  — good practice: shown, but does not stop publishing
//   info  — a task after publishing, not a condition for it
//
// Kept identical in server/src/lint/ and web/src/lib/ — a parity test checks.

// Bump when a rule changes; it is saved with every published version, so a
// version can be traced to the rules it was checked against.
export const NOTICE_LINT_VERSION = 'notice-lint-2026-09-22';

// The 22 languages of the Eighth Schedule, plus English.
const ALL_LANGUAGES = 23;
// A sentence longer than this is hard to read (S.6(3) clear and plain language).
const LONGEST_SENTENCE_WORDS = 35;
// How far after the word "grievance" a contact must appear to count as its own.
const GRIEVANCE_SECTION_CHARS = 400;

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const PHONE = /\+?\d[\d\s-]{8,}\d/;
// Addresses from the notice template that nobody replaced.
const PLACEHOLDER_EMAIL = /@example\.(com|org|net)\b/i;

// "EmailAddress" is written as "EmailAddress", "Email Address" or
// "email_address" — any of them names the item.
function itemSpellings(item) {
  const raw = String(item);
  const spaced = raw.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  return [raw, spaced].map((s) => s.toLowerCase());
}

function sentencesOf(text) {
  return text.split(/(?<=[.!?।])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

function wordCount(sentence) {
  return sentence.split(/\s+/).filter(Boolean).length;
}

// The contact given in the grievance part of the text, if any.
function grievanceContact(text) {
  const at = text.toLowerCase().indexOf('grievance');
  if (at < 0) return { section: false, contact: '' };
  const section = text.slice(at, at + GRIEVANCE_SECTION_CHARS);
  const email = section.match(EMAIL);
  if (email) return { section: true, contact: email[0] };
  const phone = section.match(PHONE);
  return { section: true, contact: phone ? phone[0] : '' };
}

/**
 * Checks one notice against Sections 5 and 6.
 *
 * @param notice  { title, body_by_language, translation_languages, translations,
 *                  covers_consent_refs, legacy_notified }
 * @param purpose the notice's Purpose record as { title, pii: [], retention },
 *                or null when it has none
 * @returns [{ id, level, ref, label, pass, why, fix }] — one row per rule, in order
 */
export function lintNotice(notice, purpose) {
  const bodies = notice?.body_by_language || {};
  const english = String(bodies.en || '');
  const lower = english.toLowerCase();
  const results = [];
  const add = (id, level, ref, label, pass, why, fix) => {
    results.push({ id, level, ref, label, pass, why: pass ? '' : why, fix: pass ? '' : fix });
  };

  // N1 — there is a notice to read.
  add('N1', 'block', 'S.5(1)', 'The English notice is written',
    english.trim() !== '',
    'The English text is empty.',
    'Write the notice in English — it is the text every other language is translated from.');

  // N2 — every data item the purpose collects is named.
  const items = purpose?.pii || [];
  const unnamed = items.filter((item) => !itemSpellings(item).some((spelling) => lower.includes(spelling)));
  let itemsWhy = '';
  if (!purpose) itemsWhy = 'This notice has no purpose record, so the data it covers is unknown.';
  else if (items.length === 0) itemsWhy = 'Its purpose lists no personal data.';
  else if (unnamed.length) itemsWhy = `Not named in the text: ${unnamed.join(', ')}.`;
  add('N2', 'block', 'S.5(1)(i)', 'Names every personal-data item it covers',
    !!purpose && items.length > 0 && unnamed.length === 0,
    itemsWhy,
    'Name each personal-data item of the purpose in the notice (S.5(1)(i)).');

  // N3 — the purpose itself is stated.
  const purposeTitle = String(purpose?.title || '').trim();
  add('N3', 'block', 'S.5(1)(i)', 'States the purpose the data is used for',
    purposeTitle !== '' && lower.includes(purposeTitle.toLowerCase()),
    purposeTitle ? `The purpose “${purposeTitle}” is not stated in the text.` : 'This notice has no purpose record.',
    'Say what the data is used for, using the purpose’s name (S.5(1)(i)).');

  // N4 — how to withdraw consent.
  add('N4', 'block', 'S.5(1)(ii) · S.6(4)', 'Explains how to withdraw consent',
    /\bwithdraw/i.test(english),
    'Nothing says how to withdraw consent.',
    'Say that consent can be withdrawn at any time, as easily as it was given (S.6(4)).');

  // N5 — how to raise a grievance, with a real contact.
  const grievance = grievanceContact(english);
  let grievanceWhy = '';
  if (!grievance.section) grievanceWhy = 'No grievance section — who to contact with a complaint.';
  else if (!grievance.contact) grievanceWhy = 'The grievance section gives no email address or phone number.';
  else if (PLACEHOLDER_EMAIL.test(grievance.contact)) grievanceWhy = `“${grievance.contact}” is the template’s placeholder address.`;
  add('N5', 'block', 'S.5(1)(ii) · S.6(3)', 'Gives a real contact for grievances',
    grievance.section && !!grievance.contact && !PLACEHOLDER_EMAIL.test(grievance.contact),
    grievanceWhy,
    'Add the Grievance Officer’s (or DPO’s) real email address or phone number (S.6(3)).');

  // N6 — the route to the Data Protection Board.
  add('N6', 'block', 'S.5(1)(iii)', 'Explains how to complain to the Data Protection Board',
    /data protection board|\bdpbi\b/i.test(english),
    'No mention of the Data Protection Board of India.',
    'Say that the principal may complain to the Data Protection Board of India (S.5(1)(iii)).');

  // N7 — every language the notice offers is really there, and up to date.
  const offered = (notice?.translation_languages || []).filter((code) => code !== 'en');
  const missing = offered.filter((code) => !String(bodies[code] || '').trim());
  const stale = offered.filter((code) => !missing.includes(code) && notice?.translations?.[code]?.status === 'stale');
  let languagesWhy = '';
  if (missing.length) languagesWhy = `Not translated yet: ${missing.join(', ')}.`;
  if (stale.length) languagesWhy += `${languagesWhy ? ' ' : ''}The English changed since: ${stale.join(', ')}.`;
  add('N7', 'block', 'S.5(3)', 'Every language it offers is translated and up to date',
    missing.length === 0 && stale.length === 0,
    languagesWhy,
    'Press Translate, or untick the languages you do not offer (S.5(3)).');

  // N8 — one purpose, not a bundle.
  const covers = (notice?.covers_consent_refs || []).length;
  add('N8', 'block', 'S.6(1)', 'Covers one purpose (no bundling)',
    covers <= 1,
    `It covers ${covers} consents at once.`,
    'Split it into one notice per purpose — one affirmative action each (S.6(1)).');

  // N9 — the retention it states is the purpose record's.
  const retention = String(purpose?.retention || '').trim();
  add('N9', 'warn', 'good practice', 'States the same retention as the purpose record',
    retention !== '' && lower.includes(retention.toLowerCase()),
    retention ? `The purpose record says “${retention}”, the text does not.` : 'The purpose record has no retention period.',
    'Make the notice and the purpose record state the same retention period.');

  // N10 — plain language.
  const long = sentencesOf(english).filter((s) => wordCount(s) > LONGEST_SENTENCE_WORDS);
  add('N10', 'warn', 'S.6(3)', `Plain language — no sentence over ${LONGEST_SENTENCE_WORDS} words`,
    long.length === 0,
    `${long.length} sentence${long.length === 1 ? ' is' : 's are'} over ${LONGEST_SENTENCE_WORDS} words.`,
    'Split long sentences so the notice is clear and plain (S.6(3)).');

  // N11 — every Eighth-Schedule language (the Act asks for the option).
  const withText = Object.keys(bodies).filter((code) => String(bodies[code] || '').trim()).length;
  add('N11', 'warn', 'S.5(3)', 'Available in English + all 22 scheduled languages',
    withText >= ALL_LANGUAGES,
    `Available in ${withText} of ${ALL_LANGUAGES}.`,
    'Tick “All languages” and press Translate (S.5(3)).');

  // N12 — principals who consented before the Act have been told.
  add('N12', 'info', 'S.5(2)', 'Sent to principals who consented before the Act',
    !!notice?.legacy_notified,
    'Principals who consented before the Act have not received this notice yet.',
    'Send this notice to principals whose consent pre-dates the Act (S.5(2)).');

  return results;
}

// The rules that stop Request approval and Publish.
export function blockingProblems(results) {
  return results.filter((result) => result.level === 'block' && !result.pass);
}

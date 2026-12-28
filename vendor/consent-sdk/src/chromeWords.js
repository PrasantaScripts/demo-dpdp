// Helpers for the widget's own words. The words themselves come with the
// screen's design (the CMP's widgetWords, in every language), with English
// from FALLBACK_DESIGN in screen.js filling any gap (screen.js wordsOf).

/** '{count} of {total} selected' with the numbers filled in. */
export function fill(template, values) {
  let text = String(template || '');
  for (const [name, value] of Object.entries(values)) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

/**
 * The language a word is shown in: the reader's when the design has it in
 * their language, otherwise English (it fell back) — for the lang attribute,
 * so a screen reader pronounces it right. null when it is the reader's own.
 */
export function wordLanguage(design, language, key) {
  if (language === 'en') return null;
  const own = design?.strings?.[language]?.[key];
  return typeof own === 'string' && own.trim() !== '' ? null : 'en';
}

// Languages written right to left (the CMP's language list).
const RIGHT_TO_LEFT = ['ur', 'ks'];

export function directionOf(language) {
  return RIGHT_TO_LEFT.includes(language) ? 'rtl' : 'ltr';
}

/** "12 Nov 2026" in the reader's language, or '' for a missing date. */
export function formatDay(value, language) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleDateString(`${language}-IN`, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

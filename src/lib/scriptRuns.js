/**
 * Splits text into runs by script, so the Devanagari and Bengali parts of a
 * mixed string ("In-app (हिन्दी)") can each carry their own lang attribute
 * (docs/DESIGN.md §4 "Scripts", WCAG 3.1.2 language of parts).
 *
 *   scriptRuns('In-app (हिन्दी)')
 *   // → [{ text: 'In-app (', lang: null }, { text: 'हिन्दी', lang: 'hi' }, { text: ')', lang: null }]
 *
 * Spaces, digits and punctuation stay inside a Devanagari or Bengali run only
 * when the same script continues after them ("कमला बाई" is one run); anywhere
 * else they belong to the surrounding (unmarked) text.
 *
 * @param {string|null|undefined} text
 * @returns {{ text: string, lang: 'hi'|'bn'|null }[]}
 */
export function scriptRuns(text) {
  const source = typeof text === 'string' ? text : String(text ?? '');
  const characters = Array.from(source);
  const runs = [];

  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index];
    let lang = scriptOf(character);
    if (lang === undefined) {
      // A neutral character joins an Indic run only if that script goes on.
      const previous = runs.length > 0 ? runs[runs.length - 1].lang : null;
      lang = previous !== null && nextScript(characters, index + 1) === previous ? previous : null;
    }
    const last = runs[runs.length - 1];
    if (last && last.lang === lang) last.text += character;
    else runs.push({ text: character, lang });
  }
  return runs;
}

/** 'hi' for Devanagari, 'bn' for Bengali, null for other letters, undefined for neutral characters. */
function scriptOf(character) {
  if (/[ऀ-ॿ]/.test(character)) return 'hi';
  if (/[ঀ-৿]/.test(character)) return 'bn';
  if (/[\p{L}]/u.test(character)) return null;
  return undefined;
}

/** The script of the next character that has one, or null when only neutral characters follow. */
function nextScript(characters, start) {
  for (let index = start; index < characters.length; index += 1) {
    const lang = scriptOf(characters[index]);
    if (lang !== undefined) return lang;
  }
  return null;
}

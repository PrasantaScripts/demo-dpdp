// Cleans database text for display (docs/DESIGN.md §11: no `&mdash;`
// literals and no escaped quotes in rendered text). Content imported from
// other systems sometimes arrives HTML-encoded ("Notice &mdash; v2") or with
// escaped quotes ("\'For You\'"). React already escapes whatever we render,
// so decoding here is safe: the result is shown as text, never parsed as HTML.
//
// This is a pure function on purpose: no innerHTML or DOMParser, so it works
// the same in the browser, in tests and on the server.

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  middot: '·',
  bull: '•',
  rarr: '→',
  larr: '←',
  times: '×',
  copy: '©',
  reg: '®',
  trade: '™',
  deg: '°'
};

// One entity: "&mdash;", "&#8212;" or "&#x2014;".
const ENTITY_PATTERN = /&(#\d+|#x[0-9a-f]+|[a-z]+);/gi;

// A backslash that escapes a quote: \' or \"
const ESCAPED_QUOTE_PATTERN = /\\(['"])/g;

const HIGHEST_CODE_POINT = 0x10ffff;

/** Turns a numeric entity body ("#8212" or "#x2014") into its character, or null if invalid. */
function decodeNumericEntity(entityBody) {
  const isHex = entityBody[1] === 'x' || entityBody[1] === 'X';
  const codePoint = isHex ? parseInt(entityBody.slice(2), 16) : parseInt(entityBody.slice(1), 10);
  const isSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
  if (!Number.isFinite(codePoint) || codePoint <= 0 || codePoint > HIGHEST_CODE_POINT || isSurrogate) {
    return null;
  }
  return String.fromCodePoint(codePoint);
}

/**
 * Decodes HTML entities and removes escape backslashes before quotes.
 * Unknown entities and all other text (including Devanagari and Bengali)
 * are left exactly as they are. Decoding is a single pass, so
 * "&amp;lt;" becomes "&lt;", not "<".
 * @param {string|null|undefined} text
 * @returns {string}
 */
export function decodeDisplayText(text) {
  if (text === null || text === undefined) return '';
  const source = String(text);

  const withEntitiesDecoded = source.replace(ENTITY_PATTERN, (wholeEntity, entityBody) => {
    if (entityBody.startsWith('#')) {
      const character = decodeNumericEntity(entityBody);
      return character === null ? wholeEntity : character;
    }
    const namedCharacter = NAMED_ENTITIES[entityBody.toLowerCase()];
    return namedCharacter === undefined ? wholeEntity : namedCharacter;
  });

  return withEntitiesDecoded.replace(ESCAPED_QUOTE_PATTERN, '$1');
}

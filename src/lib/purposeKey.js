// Purpose keys arrive in two spellings: the analysis graph and older records use
// CamelCase activity names (`CustomerAccountRegistration`), while Purpose.key
// is validated as lower_snake_case (`customer_account_registration`). Compare
// them through this, never with ===, or the same purpose looks like two.
export function normalizePurposeKey(key) {
  return String(key || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

export function sameKey(a, b) {
  return normalizePurposeKey(a) === normalizePurposeKey(b);
}

// Everything the notice pages need to know about a purpose, from its Purpose
// record (the real activities imported from the analysis graph — there is no
// static catalogue since 2026-11-13). Returns null when the application has
// no record for the key.
export function resolvePurpose(key, purposes = []) {
  const real = purposes.find((p) => p.key === key) || purposes.find((p) => sameKey(p.key, key));
  return describePurpose(real);
}

/**
 * resolvePurpose for many keys against one list (2026-12-09): the list is
 * indexed once, so each look-up is a Map read instead of a scan that works
 * out every record's normal spelling again. Same answers as resolvePurpose:
 * an exact key first, else the first record with the same normal spelling.
 * @returns {(key: string) => object|null}
 */
export function purposeLookup(purposes = []) {
  const byExactKey = new Map();
  const byNormalKey = new Map();
  for (const purpose of purposes) {
    const key = purpose.key;
    // The first record with a key wins, as find() does.
    if (!byExactKey.has(key)) byExactKey.set(key, purpose);
    const normalKey = normalizePurposeKey(key);
    if (!byNormalKey.has(normalKey)) byNormalKey.set(normalKey, purpose);
  }
  return (key) => describePurpose(byExactKey.get(key) || byNormalKey.get(normalizePurposeKey(key)));
}

// A Purpose record as the notice pages use it, or null for none.
function describePurpose(real) {
  if (!real) return null;
  return {
    id: real.id || null,
    key: real.key,
    title: real.title || real.key,
    pii: real.pii_types || [],
    retention: real.retention_text || '',
    activity: real.ropa_activity || '',
    source: 'purpose'
  };
}

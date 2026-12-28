// Small display helpers for Monitor. Pure functions, no React.
// Clause references are formatted by lib/formatClause.js.

/**
 * The `lang` value for text in Devanagari or Bengali script, so the
 * :lang(hi) / :lang(bn) line-height rules apply (docs/DESIGN.md §4).
 * Latin text returns undefined (no attribute).
 * @param {string|null|undefined} text
 * @returns {'hi'|'bn'|undefined}
 */
export function scriptLang(text) {
  if (typeof text !== 'string') return undefined;
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  if (/[ঀ-৿]/.test(text)) return 'bn';
  return undefined;
}

/** "1 vendor" / "3 vendors". `plural` defaults to singular + "s". */
export function pluralise(count, singular, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

/**
 * The note under Monitor's "Vendors & contracts" counts. Since 2026-11-28
 * the counts include the vendors added by hand as well as the processors the
 * lineage graph sees (docs/api-additions.md §5.3), so the note says both; the
 * server's own `vendors.line` still says "from lineage graph" only. Built
 * from the four status counts: every vendor has exactly one of them, and the
 * three that are not active need contract work.
 * @param {{ active?: number, in_progress?: number, expiring?: number, missing?: number }} vendors
 */
export function vendorsNote(vendors) {
  const needsWork = Number(vendors.in_progress || 0) + Number(vendors.expiring || 0) + Number(vendors.missing || 0);
  const total = needsWork + Number(vendors.active || 0);
  const receive = total === 1 ? 'receives' : 'receive';
  const need = needsWork === 1 ? 'needs' : 'need';
  return `${total} ${pluralise(total, 'third party', 'third parties')} ${receive} personal data (from the lineage graph and vendors added by hand) · ${needsWork} ${need} contract work`;
}

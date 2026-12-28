// Numbers are data (docs/DESIGN.md §4): Indian digit grouping, and a dash
// when there is no value, so a missing number never reads as zero.

export const EMPTY_VALUE = '—';

/** Returns a finite number for numbers and numeric strings, otherwise null. */
function toFiniteNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

/**
 * 1234567 → "12,34,567". null, undefined, '' and non-numbers → "—".
 * @param {number|string|null|undefined} value
 * @returns {string}
 */
export function formatNumber(value) {
  const number = toFiniteNumber(value);
  if (number === null) return EMPTY_VALUE;
  return number.toLocaleString('en-IN');
}

/**
 * Formats a value that is already a percentage (0 to 100, as the API sends
 * scores): 87.25 → "87.3%". null and non-numbers → "—".
 * @param {number|string|null|undefined} value
 * @param {number} [digits=1] decimal places
 * @returns {string}
 */
export function formatPercent(value, digits = 1) {
  const number = toFiniteNumber(value);
  if (number === null) return EMPTY_VALUE;
  const formatted = number.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits
  });
  return `${formatted}%`;
}

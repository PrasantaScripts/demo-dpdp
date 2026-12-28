// "3 days ago" with the exact date for a tooltip (docs/DESIGN.md §4).

const UNITS = [
  { unit: 'year', seconds: 365 * 24 * 3600 },
  { unit: 'month', seconds: 30 * 24 * 3600 },
  { unit: 'week', seconds: 7 * 24 * 3600 },
  { unit: 'day', seconds: 24 * 3600 },
  { unit: 'hour', seconds: 3600 },
  { unit: 'minute', seconds: 60 }
];

// Building an Intl formatter is slow (about a millisecond each); a table of
// a thousand rows formats a date on every row it draws while scrolling, so
// the formatters are made once and reused (TC-TABLE-04).
const relativeFormatter = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' });
const dayFormatter = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const dayTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
});

function toDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Relative description of a date ("2 days ago", "in 3 weeks", "just now").
 * Returns '' for missing or invalid input.
 */
export function formatRelative(value, now = new Date()) {
  const date = toDate(value);
  if (!date) return '';
  const secondsAgo = Math.round((now.getTime() - date.getTime()) / 1000);
  const absoluteSeconds = Math.abs(secondsAgo);
  if (absoluteSeconds < 60) return 'just now';
  for (const { unit, seconds } of UNITS) {
    if (absoluteSeconds >= seconds) {
      return relativeFormatter.format(-Math.round(secondsAgo / seconds), unit);
    }
  }
  return 'just now';
}

/** "24 Jul 2026": the day only, even when the input carries a time (expiry dates). */
export function formatDay(value) {
  const date = toDate(value);
  return date ? dayFormatter.format(date) : '';
}

/** "24 Jul 2026, 14:05" (date only when the input has no time). */
export function formatExact(value) {
  const date = toDate(value);
  if (!date) return '';
  const hasTime = !(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
  return hasTime ? dayTimeFormatter.format(date) : dayFormatter.format(date);
}

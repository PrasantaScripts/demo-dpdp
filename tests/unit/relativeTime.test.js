import { describe, it, expect } from 'vitest';
import { formatRelative, formatExact } from '../../src/lib/relativeTime.js';

const NOW = new Date('2026-11-27T12:00:00+05:30');

describe('relative and exact dates', () => {
  it('describes recent and older dates relatively', () => {
    expect(formatRelative('2026-11-27T11:59:30+05:30', NOW)).toBe('just now');
    expect(formatRelative('2026-11-27T11:00:00+05:30', NOW)).toBe('1 hour ago');
    expect(formatRelative('2026-11-24T12:00:00+05:30', NOW)).toBe('3 days ago');
    expect(formatRelative('2026-11-13T12:00:00+05:30', NOW)).toBe('2 weeks ago');
    expect(formatRelative('2026-12-04T12:00:00+05:30', NOW)).toBe('next week');
  });

  it('returns an empty string for missing or invalid input', () => {
    expect(formatRelative(null, NOW)).toBe('');
    expect(formatRelative('not a date', NOW)).toBe('');
    expect(formatExact(undefined)).toBe('');
  });

  it('gives the exact date, with the time only when the input has one', () => {
    expect(formatExact('2026-07-24')).toBe('24 Jul 2026');
    expect(formatExact('2026-07-24T14:05:00+05:30')).toMatch(/24 Jul 2026, 14:05/);
  });
});

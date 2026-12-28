import { describe, it, expect, afterEach, vi } from 'vitest';
import { greetingFor, firstNameOf, greetingLine } from '../../src/lib/greeting.js';
import { markWelcomePending, consumeWelcomePending, WELCOME_FLAG_KEY } from '../../src/lib/welcomeFlag.js';

// Fixed local dates, so the tests do not depend on when they run.
const MORNING = new Date(2026, 10, 27, 9, 0, 0);
const AFTERNOON = new Date(2026, 10, 27, 14, 0, 0);
const EVENING = new Date(2026, 10, 27, 20, 0, 0);

describe('TC-UNIT-06 greeting time-of-day and first name', () => {
  it('greets by time of day with the 12:00 and 17:00 boundaries', () => {
    expect(greetingFor(new Date(2026, 10, 27, 0, 0))).toBe('Good morning');
    expect(greetingFor(new Date(2026, 10, 27, 11, 59))).toBe('Good morning');
    expect(greetingFor(new Date(2026, 10, 27, 12, 0))).toBe('Good afternoon');
    expect(greetingFor(new Date(2026, 10, 27, 16, 59))).toBe('Good afternoon');
    expect(greetingFor(new Date(2026, 10, 27, 17, 0))).toBe('Good evening');
    expect(greetingFor(new Date(2026, 10, 27, 23, 59))).toBe('Good evening');
  });

  it('takes the first word of the name, or nothing', () => {
    expect(firstNameOf('Asha Verma')).toBe('Asha');
    expect(firstNameOf('  Asha   Verma ')).toBe('Asha');
    expect(firstNameOf('Asha')).toBe('Asha');
    expect(firstNameOf('')).toBe('');
    expect(firstNameOf('   ')).toBe('');
    expect(firstNameOf(null)).toBe('');
    expect(firstNameOf(undefined)).toBe('');
  });
});

describe('TC-WELCOME-05 greeting line', () => {
  it('reads "Good morning, Asha" / "Good afternoon, Asha" / "Good evening, Asha"', () => {
    expect(greetingLine('Asha Verma', MORNING)).toBe('Good morning, Asha');
    expect(greetingLine('Asha Verma', AFTERNOON)).toBe('Good afternoon, Asha');
    expect(greetingLine('Asha Verma', EVENING)).toBe('Good evening, Asha');
  });

  it('drops the name when the user has none', () => {
    expect(greetingLine('', MORNING)).toBe('Good morning');
    expect(greetingLine(undefined, MORNING)).toBe('Good morning');
  });
});

describe('welcome flag', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('is consumed exactly once after it is marked', () => {
    expect(consumeWelcomePending()).toBe(false);
    markWelcomePending();
    expect(window.sessionStorage.getItem(WELCOME_FLAG_KEY)).toBe('pending');
    expect(consumeWelcomePending()).toBe(true);
    expect(consumeWelcomePending()).toBe(false);
    expect(window.sessionStorage.getItem(WELCOME_FLAG_KEY)).toBeNull();
  });

  it('never throws when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => markWelcomePending()).not.toThrow();
    expect(consumeWelcomePending()).toBe(false);
  });
});

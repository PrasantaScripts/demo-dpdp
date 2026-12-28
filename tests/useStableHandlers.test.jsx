// useStableHandlers (performance review, 2026-12-08): the editors' actions
// keep one identity, so memoised parts of the page are not drawn again on
// every key, while still running the newest code.
// T-PERF-16 appears verbatim in the test title.
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useStableHandlers } from '../src/hooks/useStableHandlers.js';

describe('useStableHandlers', () => {
  it('T-PERF-16 the same functions on every render, each running what the latest render defined, with its return value', () => {
    const { result, rerender } = renderHook(({ text }) => useStableHandlers({
      read: () => text,
      join: (prefix) => `${prefix}${text}`
    }), { initialProps: { text: 'first' } });

    const firstHandlers = result.current;
    expect(firstHandlers.read()).toBe('first');

    rerender({ text: 'second' });
    expect(result.current).toBe(firstHandlers);
    expect(result.current.read).toBe(firstHandlers.read);
    expect(firstHandlers.read()).toBe('second');
    expect(firstHandlers.join('> ')).toBe('> second');
  });
});

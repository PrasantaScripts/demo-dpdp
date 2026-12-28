import { describe, it, expect, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMediaQuery } from '@/hooks/useMediaQuery.js';

const originalMatchMedia = window.matchMedia;

/** A matchMedia whose answer the test can flip, notifying listeners. */
function installControllableMatchMedia(initialMatches) {
  let matches = initialMatches;
  const listeners = new Set();
  window.matchMedia = (query) => ({
    get matches() { return matches; },
    media: query,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener)
  });
  return {
    setMatches(next) {
      matches = next;
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size
  };
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe('useMediaQuery', () => {
  it('follows the media query as it starts and stops matching', () => {
    const media = installControllableMatchMedia(false);
    const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 1280px)'));
    expect(result.current).toBe(false);

    act(() => media.setMatches(true));
    expect(result.current).toBe(true);

    unmount();
    expect(media.listenerCount()).toBe(0);
  });

  it('returns false when matchMedia is unavailable', () => {
    window.matchMedia = undefined;
    const { result } = renderHook(() => useMediaQuery('(min-width: 1280px)'));
    expect(result.current).toBe(false);
  });
});

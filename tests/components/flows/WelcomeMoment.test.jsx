import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';

// prefersReducedMotion reads the OS setting; each test chooses it.
const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('@/components/theme/ThemeProvider.jsx', () => ({
  prefersReducedMotion: () => motion.reduced
}));

import { WelcomeMoment, MIN_MS, MAX_MS } from '../../../src/components/flows/WelcomeMoment.jsx';

function renderWelcome(props = {}) {
  const onDone = vi.fn();
  const utils = render(
    <WelcomeMoment name="Asha Verma" organisationName="Acme Retail" ready={false} onDone={onDone} {...props} />
  );
  return { ...utils, onDone };
}

describe('WelcomeMoment', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 9, 0, 0));
    motion.reduced = false;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('exports the timing bounds', () => {
    expect(MIN_MS).toBe(600);
    expect(MAX_MS).toBe(1200);
  });

  it('greets the user by first name with the organisation below', () => {
    renderWelcome();
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(screen.getByText('Good morning, Asha')).toBeTruthy();
    expect(screen.getByText('Acme Retail · DPDP Service Desk')).toBeTruthy();
    const overlay = screen.getByTestId('welcome-moment');
    expect(overlay.className).toContain('fixed');
    expect(overlay.className).toContain('z-[100]');
    expect(overlay.className).toContain('bg-background');
  });

  it('drops the name and the organisation when there are none', () => {
    renderWelcome({ name: '', organisationName: '' });
    expect(screen.getByText('Good morning')).toBeTruthy();
    expect(screen.getByText('DPDP Service Desk')).toBeTruthy();
  });

  describe('TC-WELCOME-02 dismiss', () => {
    it('ends on click', () => {
      const { onDone } = renderWelcome();
      fireEvent.click(screen.getByTestId('welcome-moment'));
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('ends on any key', () => {
      const { onDone } = renderWelcome();
      fireEvent.keyDown(window, { key: 'a' });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('ends on Esc', () => {
      const { onDone } = renderWelcome();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('ends only once, then hands focus to the main region', () => {
      const main = document.createElement('main');
      main.id = 'main';
      document.body.appendChild(main);
      const { onDone } = renderWelcome();
      expect(document.activeElement).toBe(screen.getByTestId('welcome-moment'));

      fireEvent.keyDown(window, { key: 'Escape' });
      fireEvent.click(screen.getByTestId('welcome-moment'));
      act(() => { vi.advanceTimersByTime(MAX_MS); });
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(main);
    });
  });

  describe('TC-WELCOME-03 timing', () => {
    it('ends at 600ms when the data is ready immediately', () => {
      const { onDone } = renderWelcome({ ready: true });
      act(() => { vi.advanceTimersByTime(MIN_MS - 1); });
      expect(onDone).not.toHaveBeenCalled();
      act(() => { vi.advanceTimersByTime(1); });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('waits past 600ms for the data, ending as soon as it is ready', () => {
      const { onDone, rerender } = renderWelcome({ ready: false });
      act(() => { vi.advanceTimersByTime(900); });
      expect(onDone).not.toHaveBeenCalled();
      rerender(<WelcomeMoment name="Asha Verma" organisationName="Acme Retail" ready onDone={onDone} />);
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('still shows for 600ms when the data is ready early', () => {
      const { onDone, rerender } = renderWelcome({ ready: false });
      act(() => { vi.advanceTimersByTime(300); });
      rerender(<WelcomeMoment name="Asha Verma" organisationName="Acme Retail" ready onDone={onDone} />);
      expect(onDone).not.toHaveBeenCalled();
      act(() => { vi.advanceTimersByTime(300); });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('ends at 1200ms if the data is never ready', () => {
      const { onDone } = renderWelcome({ ready: false });
      act(() => { vi.advanceTimersByTime(MAX_MS - 1); });
      expect(onDone).not.toHaveBeenCalled();
      act(() => { vi.advanceTimersByTime(1); });
      expect(onDone).toHaveBeenCalledTimes(1);
    });
  });

  describe('motion', () => {
    it('rises and draws the line under full motion', () => {
      renderWelcome();
      const text = screen.getByRole('status');
      const line = screen.getByTestId('welcome-moment').querySelector('[data-part="line"]');
      expect(text.style.animation).toContain('welcome-rise');
      expect(text.style.animation).toContain('400ms');
      expect(line.style.animation).toContain('welcome-line');
      expect(line.style.animation).toContain('600ms');
    });

    it('TC-WELCOME-04 reduced motion uses no transform, only a short fade', () => {
      motion.reduced = true;
      const { onDone } = renderWelcome({ ready: true });
      const overlay = screen.getByTestId('welcome-moment');
      expect(overlay.getAttribute('data-motion')).toBe('reduced');

      const animated = [screen.getByRole('status'), overlay.querySelector('[data-part="line"]')];
      for (const element of animated) {
        expect(element.style.animation).toContain('welcome-fade');
        expect(element.style.animation).toContain('300ms');
        expect(element.style.animation).not.toContain('welcome-rise');
        expect(element.style.animation).not.toContain('welcome-line');
        expect(element.style.transform).toBe('');
      }
      // The keyframe it uses changes opacity only.
      const css = overlay.querySelector('style').textContent;
      const fadeRule = css.split('\n').find((rule) => rule.includes('@keyframes welcome-fade'));
      expect(fadeRule).not.toContain('transform');

      // Still respects the minimum.
      act(() => { vi.advanceTimersByTime(MIN_MS - 1); });
      expect(onDone).not.toHaveBeenCalled();
      act(() => { vi.advanceTimersByTime(1); });
      expect(onDone).toHaveBeenCalledTimes(1);
    });
  });
});

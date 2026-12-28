// 2026-11-18 (product owner): feedback while things run.
//   - The translation box opens and closes smoothly, closes by itself once
//     every language is done, and says so (T-TRN-10 .. T-TRN-13).
//   - The step button shows a spinner and "Publishing…" while its action runs
//     (T-STEP-06).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { TranslationProgress, translatedMessage } from '../src/features/consent/TranslationProgress.jsx';
import { NextStep } from '../src/features/consent/PublishSteps.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = '';
  vi.useRealTimers();
});

const box = () => document.querySelector('[data-testid="translation-progress"]');
const run = (states) => ({ nothingToDo: false, languages: Object.fromEntries(Object.entries(states).map(([code, state]) => [code, { state }])) });

describe('Translation box', () => {
  it('T-TRN-10 opens with a soft animation; when every language is done it says so, then closes by itself', async () => {
    vi.useFakeTimers();
    const onHide = vi.fn();
    const onSucceeded = vi.fn();
    await act(async () => {
      root.render(<TranslationProgress run={run({ hi: 'working', bn: 'waiting' })} onHide={onHide} onSucceeded={onSucceeded} onRetry={() => {}} />);
    });
    expect(box().className).toContain('progress-pop');
    expect(box().dataset.leaving).toBe('false');

    await act(async () => {
      root.render(<TranslationProgress run={run({ hi: 'done', bn: 'done' })} onHide={onHide} onSucceeded={onSucceeded} onRetry={() => {}} />);
    });
    expect(onSucceeded).toHaveBeenCalledTimes(1);
    expect(onSucceeded).toHaveBeenCalledWith(['hi', 'bn']);
    expect(onHide).not.toHaveBeenCalled();

    // A moment to read "All 2 languages translated", then it fades out …
    await act(async () => { vi.advanceTimersByTime(1600); });
    expect(box().dataset.leaving).toBe('true');
    // … and is gone.
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(onHide).toHaveBeenCalledTimes(1);
    expect(onSucceeded).toHaveBeenCalledTimes(1);
  });

  it('T-TRN-11 a language that failed keeps the box open, with Retry — nothing is announced', async () => {
    vi.useFakeTimers();
    const onHide = vi.fn();
    const onSucceeded = vi.fn();
    await act(async () => {
      root.render(<TranslationProgress run={run({ hi: 'done', bn: 'failed' })} onHide={onHide} onSucceeded={onSucceeded} onRetry={() => {}} />);
    });
    await act(async () => { vi.advanceTimersByTime(5000); });
    expect(onHide).not.toHaveBeenCalled();
    expect(onSucceeded).not.toHaveBeenCalled();
    expect(box().textContent).toContain('Retry failed (1)');
  });

  it('T-TRN-12 ✕ closes it smoothly too', async () => {
    vi.useFakeTimers();
    const onHide = vi.fn();
    await act(async () => {
      root.render(<TranslationProgress run={run({ hi: 'done', bn: 'failed' })} onHide={onHide} onRetry={() => {}} />);
    });
    await act(async () => { document.querySelector('[aria-label="Hide"]').click(); });
    expect(box().dataset.leaving).toBe('true');
    expect(onHide).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('T-TRN-13 "nothing to send" closes by itself, without a success message', async () => {
    vi.useFakeTimers();
    const onHide = vi.fn();
    const onSucceeded = vi.fn();
    await act(async () => {
      root.render(<TranslationProgress run={{ nothingToDo: true, languages: {} }} onHide={onHide} onSucceeded={onSucceeded} onRetry={() => {}} />);
    });
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(onHide).toHaveBeenCalledTimes(1);
    expect(onSucceeded).not.toHaveBeenCalled();
  });

  it('T-TRN-14 the success message names the languages in the app\'s order (not the order they finished), or counts them', () => {
    expect(translatedMessage(['hi'])).toBe('Translated into Hindi');
    expect(translatedMessage(['hi', 'bn'])).toBe('Translated into Bengali and Hindi');
    expect(translatedMessage(['bn', 'hi'])).toBe('Translated into Bengali and Hindi');
    expect(translatedMessage(['ta', 'hi', 'bn'])).toBe('Translated into Bengali, Hindi and Tamil');
    expect(translatedMessage(['hi', 'bn', 'ta', 'te'])).toBe('Translated into 4 languages');
  });
});

describe('Step button', () => {
  const PROGRESS = { message: { text: 'Ready. You can approve and publish this yourself.', tone: 'ok' }, action: { kind: 'self_publish', label: 'Approve & publish' } };

  it('T-STEP-06 while its action runs: a spinner and "Publishing…", and it cannot be pressed again', async () => {
    await act(async () => { root.render(<NextStep progress={PROGRESS} onAction={() => {}} workingKind={null} />); });
    const button = () => [...document.querySelectorAll('button')].at(-1);
    expect(button().textContent).toBe('Approve & publish');
    expect(button().getAttribute('aria-busy')).toBeNull();

    await act(async () => { root.render(<NextStep progress={PROGRESS} onAction={() => {}} workingKind="self_publish" disabled />); });
    expect(button().textContent).toBe('Publishing…');
    expect(button().querySelector('.animate-spin')).not.toBeNull();
    expect(button().getAttribute('aria-busy')).toBe('true');
    expect(button().disabled).toBe(true);
  });
});

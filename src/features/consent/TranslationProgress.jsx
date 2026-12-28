import React, { useEffect, useRef, useState } from 'react';
import { Check, X, Loader2, Clock, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANG_BY_CODE, SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';

// What Translate is doing, language by language (2026-11-11). Each language is
// its own request, so each shows up here — and in the preview — as soon as it
// is ready, and one that fails does not stop the others. Shared with Notice
// design: the props and behaviour stay as they are.
//
// It opens and closes smoothly (the progress-pop rule), and once every
// language is done it says so (onSucceeded — the page shows a success
// message) and closes by itself after a moment. A language that failed keeps
// it open, with Retry.
//
// run: { languages: { [code]: { state: 'waiting'|'working'|'done'|'failed', message? } },
//        nothingToDo: boolean }

const STATE_LOOK = {
  waiting: { icon: Clock, className: 'border-border bg-card text-muted-foreground', label: 'waiting' },
  working: { icon: Loader2, className: 'border-info/40 bg-info-soft text-info', label: 'translating', spin: true },
  done: { icon: Check, className: 'border-success/30 bg-success-soft text-success', label: 'done' },
  failed: { icon: X, className: 'border-critical/30 bg-critical-soft text-critical', label: 'failed' }
};

// How long a finished box stays, so "All N languages translated" can be read.
const AUTO_HIDE_MS = 1600;
// How long the closing animation runs (.progress-pop[data-leaving] in styles.css).
const LEAVE_MS = 220;

const ICON_BUTTON = 'inline-flex size-6 items-center justify-center text-muted-foreground state-layer';

// "Translated into Bengali and Hindi"; past three, "Translated into 22
// languages". In the app's own language order, not the order they finished.
export function translatedMessage(codes) {
  const order = SCHEDULED_LANGUAGES.map((language) => language.code);
  const inOrder = [...codes].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const names = inOrder.map((code) => LANG_BY_CODE[code]?.name || code);
  if (names.length > 3) return `Translated into ${names.length} languages`;
  if (names.length <= 1) return `Translated into ${names[0] || 'no language'}`;
  return `Translated into ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function TranslationProgress({ run, onRetry, onHide, onSucceeded }) {
  const [leaving, setLeaving] = useState(false);
  const closingTimer = useRef(null);
  // Said once per successful run (a retry that succeeds says it again).
  const announced = useRef(false);

  const entries = Object.entries(run.languages || {});
  const total = entries.length;
  const done = entries.filter(([, entry]) => entry.state === 'done').length;
  const failed = entries.filter(([, entry]) => entry.state === 'failed').length;
  const running = done + failed < total;
  const succeeded = !!run.nothingToDo || (total > 0 && !running && failed === 0);

  // Fades out, then goes.
  function close() {
    if (closingTimer.current) return;
    setLeaving(true);
    closingTimer.current = setTimeout(() => onHide(), LEAVE_MS);
  }

  useEffect(() => () => clearTimeout(closingTimer.current), []);

  useEffect(() => {
    if (!succeeded) {
      announced.current = false;
      return undefined;
    }
    if (!run.nothingToDo && !announced.current) {
      announced.current = true;
      onSucceeded?.(entries.filter(([, entry]) => entry.state === 'done').map(([code]) => code));
    }
    const timer = setTimeout(close, AUTO_HIDE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [succeeded]);

  const frame = (className, children) => (
    <div data-testid="translation-progress" data-leaving={String(leaving)} aria-live="polite"
      className={cn('progress-pop mt-3 border', className)}>
      {children}
    </div>
  );

  if (run.nothingToDo) {
    return frame('border-success/30 bg-success-soft px-3 py-2', (
      <div className="flex items-center gap-2 text-sm text-success">
        <Check size={14} aria-hidden="true" />
        <span className="flex-1">Every language is already translated — nothing to send.</span>
        <button type="button" className={ICON_BUTTON} aria-label="Hide" onClick={close}><X size={14} /></button>
      </div>
    ));
  }

  let heading;
  if (running) heading = `Translating ${done} of ${total} languages…`;
  else if (failed > 0) heading = `${done} of ${total} languages translated · ${failed} failed`;
  else heading = `All ${total} languages translated`;

  return frame('border-border bg-muted px-3 py-2.5', (
    <>
      <div className="flex items-center gap-2">
        <span className={cn('text-sm font-medium text-foreground', !running && failed > 0 && 'text-critical', !running && failed === 0 && 'text-success')}>
          {heading}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {!running && failed > 0 && (
            <button type="button" onClick={onRetry}
              className="inline-flex h-7 items-center gap-1.5 border border-input bg-card px-2 text-sm text-foreground state-layer">
              <RotateCcw size={13} aria-hidden="true" /> Retry failed ({failed})
            </button>
          )}
          {!running && (
            <button type="button" className={ICON_BUTTON} aria-label="Hide" onClick={close}><X size={14} /></button>
          )}
        </span>
      </div>

      <div className="mt-2 h-1 overflow-hidden bg-border">
        {/* Grows with transform, not width, so the bar never re-lays out the panel. */}
        <div className={cn('h-full w-full origin-left transition-transform duration-200 ease-out', failed > 0 && !running ? 'bg-warning' : 'bg-primary')}
          style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {entries.map(([code, entry]) => {
          const look = STATE_LOOK[entry.state] || STATE_LOOK.waiting;
          const Icon = look.icon;
          const name = LANG_BY_CODE[code]?.native || code;
          return (
            <span key={code} data-translation={code} data-state={entry.state} lang={code}
              title={entry.message ? `${LANG_BY_CODE[code]?.name || code}: ${entry.message}` : `${LANG_BY_CODE[code]?.name || code}: ${look.label}`}
              className={cn('inline-flex items-center gap-1 border px-1.5 py-0.5 text-xs transition-colors duration-200', look.className)}>
              <Icon size={11} aria-hidden="true" className={cn(look.spin && 'animate-spin')} />
              {name}
            </span>
          );
        })}
      </div>
    </>
  ));
}

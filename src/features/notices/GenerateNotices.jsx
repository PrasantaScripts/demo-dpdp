import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, FileStack, Check, X, Loader2, Clock, RotateCcw, FileText, TriangleAlert } from 'lucide-react';
import * as aiApi from '../../api/ai.api.js';
import * as noticesApi from '../../api/notices.api.js';
import * as consentApi from '../../api/consent.api.js';
import * as settingsApi from '../../api/settings.api.js';
import { getPageFor } from '../../api/ui.api.js';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/primitives/dialog.jsx';
import { EmptyState, LoadingBlock } from '@/components/display/EmptyState.jsx';
import { cn } from '@/lib/utils.js';
import { ConfirmDialog, useConfirmDialog } from './ConfirmDialog.jsx';
import { purposesWithoutNotice } from './noticeGaps.js';
import { LANG_BY_CODE, SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';
import { loadFailedTitle } from '@/lib/errorCopy.js';

// AI notice generation (2026-11-16, product owner's request).
//
// useGenerateNotices — the state of "Generate notices": one notice for every
// purpose without one. The server writes each one (Kimi K3 for the English,
// Sarvam for the languages ticked in the pop-up) and saves it as a draft. One
// request per purpose, one after another, so each purpose's progress shows and
// one failure does not stop the rest. The Notices page puts its button in the
// page header and its status under it.
//
// GenerateNoticesPanel — button and status together (Settings → Applications).
// GenerateNoticesDialog — the same, started from one application's row there.
// GeneratedNoticeBar — in the notice editor: says the notice was generated,
// and puts it back the way it was generated ("Restore original").

const nameOf = (code) => LANG_BY_CODE[code]?.name || code;

// "English, Hindi and Bengali"
function listOfNames(codes) {
  const names = codes.map(nameOf);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function hasWayToReach(contact) {
  return [contact?.email, contact?.phone].some((value) => typeof value === 'string' && value.trim() !== '');
}

// What the server is sent for one purpose without a notice: a purpose only in
// the analysis graph is described (it has no record yet); a saved one goes by
// key. `languages`: the ones ticked in the pop-up, besides English.
function requestFor(applicationId, gap, languages) {
  if (gap.source === 'graph' && gap.seedPurpose) {
    const seed = gap.seedPurpose;
    return {
      application_id: applicationId,
      purpose_key: seed.key,
      languages,
      purpose: {
        title: seed.title,
        pii_types: seed.pii || [],
        retention_text: seed.retention_text || '',
        activity: seed.activity || ''
      }
    };
  }
  return { application_id: applicationId, purpose_key: gap.key, languages };
}

// The 22 languages besides English, in the order the app lists them.
const OTHER_LANGUAGES = SCHEDULED_LANGUAGES.filter((language) => language.code !== 'en');

// Tick boxes for the languages a run writes each notice in. English is always
// written, so it is ticked and cannot be unticked. `picked`: the other codes.
function LanguageChooser({ picked, onChange }) {
  function toggle(code) {
    const next = picked.includes(code) ? picked.filter((item) => item !== code) : [...picked, code];
    // Kept in the app's order, whatever order they were ticked in.
    onChange(OTHER_LANGUAGES.map((language) => language.code).filter((item) => next.includes(item)));
  }
  const summary = picked.length === 0
    ? 'English only'
    : `English + ${picked.length} language${picked.length === 1 ? '' : 's'}`;

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-medium text-foreground">Languages</span>
        <span className="text-sm text-muted-foreground">{summary}</span>
        <span className="ml-auto flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(OTHER_LANGUAGES.map((language) => language.code))}>Select all</Button>
          <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onChange([])}>Clear</Button>
        </span>
      </div>
      <div className="grid max-h-[42vh] grid-cols-2 gap-px overflow-y-auto border border-border bg-border sm:grid-cols-3">
        {SCHEDULED_LANGUAGES.map((language) => {
          const isEnglish = language.code === 'en';
          const checked = isEnglish || picked.includes(language.code);
          return (
            <label
              key={language.code}
              className={cn(
                'flex min-w-0 cursor-pointer select-none items-center gap-2 bg-card px-2.5 py-1.5 state-layer',
                checked && 'bg-primary/5',
                isEnglish && 'cursor-default'
              )}
            >
              <input
                type="checkbox"
                data-testid={`lang-${language.code}`}
                checked={checked}
                disabled={isEnglish}
                onChange={() => toggle(language.code)}
                className="size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0">
                <span lang={isEnglish ? undefined : language.code} className="block truncate text-sm text-foreground">{language.native}</span>
                <span className="block truncate text-xs text-muted-foreground">{isEnglish ? 'English · always' : language.name}</span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

const titleOf = (gap) => gap.seedPurpose?.title || gap.title || gap.key;

// How each purpose's row looks, by where it stands.
const STATE_LOOK = {
  waiting: { icon: Clock, iconClass: 'text-muted-foreground', label: 'Waiting' },
  working: { icon: Loader2, iconClass: 'text-primary', label: 'Writing', spin: true },
  paused: { icon: Clock, iconClass: 'text-warning', label: 'Paused' },
  done: { icon: Check, iconClass: 'text-success', label: 'Saved' },
  failed: { icon: X, iconClass: 'text-critical', label: 'Failed' }
};

// The small line under a purpose: what it is doing, or what is left to do.
function detailLine(item) {
  if (item.state === 'working') return 'Writing and translating…';
  if (item.state === 'paused' || item.state === 'failed') return item.message;
  if (item.state !== 'done') return '';
  const parts = [];
  if (item.untranslated.length > 0) parts.push(`${listOfNames(item.untranslated)} not translated — use Translate in the notice`);
  if (item.checksToFix.length > 0) parts.push(`still to fix: ${item.checksToFix.join(', ')}`);
  return parts.join(' · ');
}

const DETAIL_TONE = {
  failed: 'text-critical',
  paused: 'text-warning',
  working: 'text-muted-foreground',
  done: 'text-muted-foreground'
};

// The AI allows each person only so many generations a minute (server:
// AI_RATE_LIMIT_PER_MIN). Hitting it is not a failure: the purpose waits and
// is tried again, a few times, before it is reported.
const RATE_LIMIT_RETRIES = 4;
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function isRateLimited(error) {
  return error?.response?.status === 429 || error?.response?.data?.error?.code === 'RATE_LIMITED';
}

// The run's progress: a summary with a bar and the counts, then one row per
// purpose. `onHide`: the ✕ that clears it once the run has finished.
function GenerationProgress({ run, running, onHide }) {
  const done = run.filter((item) => item.state === 'done').length;
  const failed = run.filter((item) => item.state === 'failed').length;
  const toGo = run.length - done - failed;
  const percent = run.length === 0 ? 0 : Math.round(((done + failed) / run.length) * 100);
  const heading = running
    ? `Generating ${Math.min(done + failed + 1, run.length)} of ${run.length}…`
    : `${done} of ${run.length} notices generated${failed ? ` · ${failed} failed` : ''}`;

  return (
    <div data-testid="generate-progress" className="border border-border bg-card">
      <div className="flex flex-col gap-2 border-b border-border px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-foreground" aria-live="polite">{heading}</span>
          <span data-testid="generate-counts" className="ml-auto flex items-center gap-3 text-xs tabular-nums text-muted-foreground">
            <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="size-2 bg-success" />{done} saved</span>
            {failed > 0 && <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="size-2 bg-critical" />{failed} failed</span>}
            {toGo > 0 && <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="size-2 bg-muted-foreground" />{toGo} to go</span>}
            {!running && (
              <Button type="button" variant="ghost" size="icon-sm" className="size-7" data-testid="generate-hide" aria-label="Hide" title="Hide" onClick={onHide}>
                <X aria-hidden="true" />
              </Button>
            )}
          </span>
        </div>
        <div className="h-1 overflow-hidden bg-muted" role="progressbar" aria-label="Generating notices" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          {/* Steps without animating its width (a layout property). */}
          <div data-testid="generate-bar" className="h-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <ul className="m-0 max-h-[30vh] list-none divide-y divide-border overflow-y-auto p-0">
        {run.map((item) => {
          const look = STATE_LOOK[item.state];
          const Icon = look.icon;
          const detail = detailLine(item);
          return (
            <li key={item.id} className="flex items-start gap-3 px-3 py-2">
              <Icon className={cn('mt-0.5 size-4 shrink-0', look.iconClass, look.spin && 'animate-spin')} aria-label={look.label} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm text-foreground">{item.title}</span>
                  {item.state === 'done' && (
                    <span className="ml-auto flex shrink-0 items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{item.code}</span>
                      <span className="border border-border px-1.5 text-xs text-muted-foreground">draft</span>
                    </span>
                  )}
                </div>
                {detail && <div className={cn('mt-0.5 text-xs', DETAIL_TONE[item.state])}>{detail}</div>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// The state of one Generate notices run. A page that shows the panel in more
// than one place keeps it with useGenerationRun and passes it in as
// `runState`, so the progress survives the panel moving.
export function useGenerationRun() {
  // [{ id, title, state, message, code, untranslated, checksToFix }]
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(false);
  const stopRequested = useRef(false);
  return { run, setRun, running, setRunning, stopRequested };
}

/**
 * Generate notices for every purpose in `gaps`. Asks the server once whether
 * the AI writer is set up. Returns what the button and the status show, and
 * `chooser`, the language pop-up to render once.
 * `rateLimitWaitMs`: how long a purpose waits when the AI's per-minute limit is hit.
 */
export function useGenerateNotices({
  applicationId, gaps, contact, canWrite, onGenerated, onFinished, runState, rateLimitWaitMs = 20000
}) {
  // null while asking the server whether the AI is set up.
  const [aiAvailable, setAiAvailable] = useState(null);
  // The languages besides English each notice is translated into (server .env).
  const [translatedInto, setTranslatedInto] = useState(['hi', 'bn']);
  const ownRunState = useGenerationRun();
  const { run, setRun, running, setRunning, stopRequested } = runState || ownRunState;
  // The language pop-up: open or not, and the languages ticked in it.
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState([]);

  useEffect(() => {
    if (!canWrite) return;
    aiApi.getAiStatus()
      .then((status) => {
        setAiAvailable(!!status?.available);
        if (Array.isArray(status?.notice_languages)) setTranslatedInto(status.notice_languages);
      })
      .catch(() => setAiAvailable(false));
  }, [canWrite]);

  const contactMissing = !hasWayToReach(contact);
  let blockedReason = '';
  if (contactMissing) blockedReason = 'Add the DPO / Grievance Officer first';
  else if (aiAvailable === false) blockedReason = 'The AI writer is not set up — add the Amazon Bedrock settings to the server’s .env';
  else if (gaps.length === 0) blockedReason = 'Every purpose already has a notice';

  function updateItem(id, changes) {
    setRun((items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  // Generate notices opens the pop-up, with the server's default languages ticked.
  function openChooser() {
    const defaults = translatedInto.filter((code) => code !== 'en');
    setPicked(OTHER_LANGUAGES.map((language) => language.code).filter((code) => defaults.includes(code)));
    setChoosing(true);
  }

  async function generateAll(languages) {
    // The rows as they are now: the list shrinks as notices are made.
    const toDo = [...gaps];
    setRun(toDo.map((gap) => ({ id: gap.id, title: titleOf(gap), state: 'waiting', untranslated: [], checksToFix: [] })));
    setRunning(true);
    stopRequested.current = false;

    // One purpose at a time on purpose: each costs money and takes a few
    // seconds, and the AI allows only so many a minute per person.
    for (const gap of toDo) {
      if (stopRequested.current) break;
      for (let attempt = 0; attempt <= RATE_LIMIT_RETRIES; attempt += 1) {
        updateItem(gap.id, { state: 'working', message: '' });
        try {
          // eslint-disable-next-line no-await-in-loop
          const result = await noticesApi.generateNotice(requestFor(applicationId, gap, languages));
          updateItem(gap.id, {
            state: 'done',
            code: result.notice?.code,
            untranslated: (result.translation_failures || []).map((failure) => failure.language),
            checksToFix: (result.failing_checks || []).map((check) => check.id)
          });
          // The new draft shows up in the worklist straight away.
          // eslint-disable-next-line no-await-in-loop
          await onGenerated?.(result.notice);
          break;
        } catch (error) {
          const canWait = isRateLimited(error) && attempt < RATE_LIMIT_RETRIES && !stopRequested.current;
          if (!canWait) {
            updateItem(gap.id, { state: 'failed', message: error?.response?.data?.error?.message || error?.message || 'Could not generate' });
            break;
          }
          updateItem(gap.id, { state: 'paused', message: 'The AI allows only so many notices a minute — continuing shortly…' });
          // eslint-disable-next-line no-await-in-loop
          await sleep(rateLimitWaitMs);
        }
      }
    }
    setRunning(false);
    // One refresh for the whole run, if the caller wants one (Notice design
    // adds each notice as it comes, then reloads its lists here).
    await onFinished?.();
  }

  const noticeWord = `notice${gaps.length === 1 ? '' : 's'}`;
  const chooser = (
    <ConfirmDialog
      open={choosing}
      onOpenChange={setChoosing}
      wide
      title={`Generate ${gaps.length} ${noticeWord} with AI`}
      description="AI writes each notice in English, translates it into the languages you tick, and saves it as a draft for you to review and send for approval. English is always included."
      confirmLabel={`Generate ${gaps.length} ${noticeWord}`}
      onConfirm={() => generateAll(picked)}
    >
      <LanguageChooser picked={picked} onChange={setPicked} />
    </ConfirmDialog>
  );

  return {
    canWrite, gaps, aiAvailable, contactMissing, blockedReason, run, running, chooser,
    openChooser,
    stop: () => { stopRequested.current = true; },
    hideRun: () => setRun(null)
  };
}

/** "Generate notices (n)" and, while a run goes, "Stop after this one". */
// variant: "outline" while another primary action is on screen (one orange
// primary at a time, review finding R-13).
export function GenerateNoticesButton({ generator, size = 'sm', variant = 'default', className }) {
  if (!generator.canWrite) return null;
  const { running, aiAvailable, blockedReason, gaps } = generator;
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-2', className)}>
      {running && (
        <Button type="button" variant="outline" size={size} onClick={generator.stop}>
          Stop after this one
        </Button>
      )}
      <Button
        type="button"
        size={size}
        variant={variant}
        disabled={running || aiAvailable === null || !!blockedReason}
        title={blockedReason || 'Write, translate and save a draft notice for each purpose without one'}
        onClick={generator.openChooser}
      >
        <FileStack aria-hidden="true" />
        {running ? 'Generating…' : `Generate notices (${gaps.length})`}
      </Button>
    </span>
  );
}

/** True when GenerateNoticesStatus has something to say without its helper line. */
export function hasGenerateStatus(generator) {
  if (!generator.canWrite) return false;
  return Boolean(generator.contactMissing || generator.aiAvailable === false || generator.run);
}

/** What stands in the way (no DPO contact, no AI writer) and the run's progress. */
export function GenerateNoticesStatus({ generator, showHelper = true, className }) {
  if (!generator.canWrite) return null;
  const { contactMissing, aiAvailable, blockedReason, run, running } = generator;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {showHelper && (
        <p className="text-xs text-muted-foreground">You pick the languages next — English is always included.</p>
      )}
      {contactMissing && (
        <div data-testid="generate-needs-contact" className="flex items-start gap-2 border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Add the DPO / Grievance Officer email or phone in{' '}
            <Link to="/settings/organization" className="underline underline-offset-2">Settings → Organization</Link>{' '}
            before generating notices — every notice must say who to contact.
          </span>
        </div>
      )}
      {!contactMissing && aiAvailable === false && (
        <p className="text-sm text-muted-foreground">{blockedReason}</p>
      )}
      {run && <GenerationProgress run={run} running={running} onHide={generator.hideRun} />}
    </div>
  );
}

// Button and status together. `centered`: the larger version for a page with
// no notice yet (kept for callers; the Notices page now composes the pieces).
export function GenerateNoticesPanel({
  applicationId, gaps, contact, canWrite, onGenerated, runState, centered = false, rateLimitWaitMs = 20000
}) {
  const generator = useGenerateNotices({ applicationId, gaps, contact, canWrite, onGenerated, runState, rateLimitWaitMs });
  // Only someone who may write notices can generate them.
  if (!canWrite) return null;
  return (
    <div className={cn('flex flex-col gap-2', centered ? 'w-full' : 'px-3 py-2.5')}>
      <GenerateNoticesButton generator={generator} size={centered ? 'default' : 'sm'} />
      <GenerateNoticesStatus generator={generator} />
      {generator.chooser}
    </div>
  );
}

// Settings → Applications → Generate notices: finds the application's purposes
// with no notice and offers the panel above for them. Its lists are refreshed
// after each notice without unmounting the panel, so the progress stays.
export function GenerateNoticesDialog({ application, onClose }) {
  const [state, setState] = useState({ loading: true, error: '', gaps: [], organization: null });
  // Kept here so the purpose cards can step aside for the progress once it starts.
  const generationRun = useGenerationRun();
  const applicationId = application?.id;

  async function loadFor(id) {
    const [graph, purposes, notices, organization] = await Promise.all([
      // null when the application has never had an analysis run.
      getPageFor('notices', id).catch(() => null),
      consentApi.listPurposes({ application_id: id }),
      noticesApi.listNotices({ application_id: id }),
      settingsApi.getOrganization()
    ]);
    return { gaps: purposesWithoutNotice({ graph, purposes, notices: notices.data || [] }), organization };
  }

  async function firstLoad() {
    setState({ loading: true, error: '', gaps: [], organization: null });
    try {
      const loaded = await loadFor(applicationId);
      setState({ loading: false, error: '', ...loaded });
    } catch (error) {
      setState({ loading: false, error: error?.response?.data?.error?.message || 'Could not load the purposes', gaps: [], organization: null });
    }
  }

  useEffect(() => {
    if (applicationId) firstLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  async function refreshQuietly() {
    try {
      const loaded = await loadFor(applicationId);
      setState((current) => ({ ...current, ...loaded }));
    } catch { /* the progress already says what happened */ }
  }

  return (
    <Dialog open={!!application} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="w-[min(800px,94vw)] max-w-none sm:min-w-[640px]">
        <DialogHeader>
          <DialogTitle>{`Generate notices — ${application?.name || ''}`}</DialogTitle>
        </DialogHeader>
        <div data-testid="generate-dialog" className="flex flex-col gap-3">
          <DialogDescription>
            AI writes a notice for each purpose that has none, translates it, and saves it as a draft
            on the Notices page for you to review and send for approval.
          </DialogDescription>
          {state.loading && <LoadingBlock lines={3} />}
          {state.error && (
            <EmptyState variant="error" title={loadFailedTitle('the purposes and notices')} description={state.error} action={{ label: 'Retry', onClick: firstLoad }} />
          )}
          {!state.loading && !state.error && (
            <>
              <div className="border border-border">
                <GenerateNoticesPanel applicationId={applicationId} gaps={state.gaps}
                  contact={state.organization?.grievance_contact}
                  canWrite onGenerated={refreshQuietly} runState={generationRun} />
              </div>
              {/* The purposes waiting for a notice; the progress replaces them once a run starts. */}
              {!generationRun.run && (
                state.gaps.length > 0 ? (
                  <div>
                    <h3 className="mb-2 text-sm font-medium text-foreground">
                      {state.gaps.length} purpose{state.gaps.length === 1 ? '' : 's'} without a notice
                    </h3>
                    <div data-testid="generate-purposes" className="grid max-h-[46vh] gap-2 overflow-y-auto sm:grid-cols-2">
                      {state.gaps.map((gap) => (
                        <div key={gap.id} className="flex items-center gap-2.5 border border-border bg-card px-3 py-2">
                          <span className="flex size-8 shrink-0 items-center justify-center bg-muted text-muted-foreground">
                            <FileText className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-foreground" title={titleOf(gap)}>{titleOf(gap)}</div>
                            <div className="text-xs text-muted-foreground">
                              {gap.piiCount ?? 0} data item{gap.piiCount === 1 ? '' : 's'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Every purpose of this application has a notice.</p>
                )
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// true when the notice's title or any language differs from what was generated.
function changedSinceGenerated(notice) {
  const original = notice.generated?.original;
  if (!original) return false;
  if ((notice.title || '') !== (original.title || '')) return true;
  const languages = new Set([...Object.keys(notice.body_by_language || {}), ...Object.keys(original.body_by_language || {})]);
  for (const language of languages) {
    const now = (notice.body_by_language?.[language] || '').trim();
    const then = (original.body_by_language?.[language] || '').trim();
    if (now !== then) return true;
  }
  return false;
}

export function GeneratedNoticeBar({ notice, dirty, onRestored }) {
  const [restoring, setRestoring] = useState(false);
  const { confirm, confirmDialog } = useConfirmDialog();
  if (!notice?.generated?.original) return null;

  const changed = dirty || changedSinceGenerated(notice);

  async function restore() {
    const sure = await confirm({
      title: 'Restore the original notice?',
      description: 'The title and the text in every language go back to how the AI generated them. Your edits will be lost.',
      confirmLabel: 'Restore original',
      tone: 'danger'
    });
    if (!sure) return;
    setRestoring(true);
    try {
      const restored = await noticesApi.restoreOriginal(notice.id);
      toast(`${notice.code} is back to the generated notice`);
      await onRestored?.(restored);
    } catch (error) {
      toast.error(error?.response?.data?.error?.message || 'Could not restore the original');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border border-border bg-muted px-3 py-1.5 text-sm text-foreground">
      <Bot className="size-4 text-muted-foreground" aria-hidden="true" />
      <span>Generated by AI · the original is kept</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="ml-auto"
        disabled={restoring || !changed}
        title={changed ? 'Go back to the notice as it was generated' : 'Nothing has changed since it was generated'}
        onClick={restore}
      >
        <RotateCcw aria-hidden="true" />
        {restoring ? 'Restoring…' : 'Restore original'}
      </Button>
      {confirmDialog}
    </div>
  );
}

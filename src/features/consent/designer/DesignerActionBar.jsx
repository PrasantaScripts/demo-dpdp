import React from 'react';
import { Button } from '../../../components/primitives/button.jsx';
import { toast } from '../../../components/primitives/sonner.jsx';
import { NextStep } from '../PublishSteps.jsx';
import { TranslationProgress, translatedMessage } from '../TranslationProgress.jsx';
import { WAIT_FOR_TRANSLATION } from './steps/NoticeLanguagesStep.jsx';

/**
 * The bar under the form, on every step: the translation progress, any
 * error, the "Unsaved changes" mark, Save draft, and the one next action for
 * the signed-in person (publishProgress / NextStep). Nothing is saved
 * automatically (D-09).
 */
export function DesignerActionBar({ designer }) {
  const {
    screen, progress, run, translating, busy, saving, workingKind, err,
    saveDraft, runStep, retryFailedTranslations, setTranslationRun
  } = designer;
  const waiting = busy || saving || translating;
  const unsaved = !screen.server_id || !!screen.edited;

  return (
    <footer className="shrink-0 border-t border-border bg-card px-6 pb-3" data-designer-actions="">
      {run && (
        <TranslationProgress run={run} onRetry={() => retryFailedTranslations(run)} onHide={() => setTranslationRun(null)}
          onSucceeded={(codes) => toast(translatedMessage(codes))} />
      )}
      {err && <p role="alert" className="mt-3 text-sm text-critical">{err}</p>}
      {progress && (
        <NextStep progress={progress} onAction={runStep} workingKind={workingKind}
          disabled={waiting} disabledTitle={translating ? WAIT_FOR_TRANSLATION : ''}>
          {unsaved && (
            <span className="inline-flex items-center gap-1.5 text-sm text-warning" role="status" data-unsaved="">
              <span aria-hidden="true" className="size-2 bg-warning" />
              {screen.server_id ? 'Unsaved changes' : 'Not saved yet'}
            </span>
          )}
          <Button type="button" variant="outline" disabled={waiting}
            title={translating ? WAIT_FOR_TRANSLATION : ''}
            aria-busy={saving || undefined}
            onClick={saveDraft}>
            {saving ? 'Saving…' : 'Save draft'}
          </Button>
        </NextStep>
      )}
    </footer>
  );
}

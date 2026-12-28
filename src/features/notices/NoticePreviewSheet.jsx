import React, { useRef } from 'react';
import { Copy, PencilLine, Volume2 } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle
} from '@/components/primitives/sheet.jsx';
import { LanguageTabs } from '../consent/LanguageTabs.jsx';
import { NextStep } from '../consent/PublishSteps.jsx';
import { WAIT_FOR_TRANSLATION } from './useNoticeWorkflow.js';
import { langAttributeOf, nameOf, previewSubtitle } from './noticeRows.js';
import { keepOpenWhileDropdownOpen } from './inlineDropdown.js';

// S.5(3): listen to the notice in the language shown, where a voice exists.
function ListenBlock({ row, language, workflow }) {
  const { audio } = workflow;
  if (!row.audioLangs.includes(language)) {
    return (
      <p className="border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
        Listening is not available in {nameOf(language)} yet.
      </p>
    );
  }
  const ready = audio.key.startsWith(`${row.notice.id}:${language}:`) && audio.url;
  return (
    <div className="flex flex-wrap items-center gap-2 border border-border bg-muted px-3 py-2">
      <Volume2 className="size-4 text-muted-foreground" aria-hidden="true" />
      <span className="text-sm font-medium text-foreground">Listen to this notice · {nameOf(language)}</span>
      {ready ? (
        <audio controls autoPlay src={audio.url} className="mt-1 w-full" />
      ) : (
        <Button type="button" variant="outline" size="sm" className="ml-auto bg-card" disabled={audio.loading}
          onClick={() => workflow.listen(row.notice, language)}>
          {audio.loading ? 'Preparing audio…' : 'Listen'}
        </Button>
      )}
      {audio.error && <span className="w-full text-sm text-critical">{audio.error}</span>}
    </div>
  );
}

/**
 * The notice as a data principal reads it, read-only: a tab per language with
 * text, Listen, the text itself, the next approval step (so an approver can
 * approve right after reading), Copy and — for a database notice someone may
 * edit — Edit body.
 */
function NoticePreviewSheetView({ row, text, canWrite, workflow }) {
  const contentRef = useRef(null);
  const open = workflow.previewOpen && !!row;
  // The preview's languages: English first, then every other one with text.
  const languages = row?.notice ? ['en', ...row.languages.filter((code) => code !== 'en')] : ['en'];
  const shownLang = languages.includes(workflow.previewLang) ? workflow.previewLang : 'en';
  const shownText = shownLang === 'en' ? text : row?.notice?.body_by_language?.[shownLang] || '';
  const { progress, translating } = workflow;

  function copyText() {
    navigator.clipboard?.writeText?.(shownText);
    toast('Notice copied');
  }

  return (
    <Sheet open={open} onOpenChange={workflow.setPreviewOpen}>
      <SheetContent ref={contentRef} data-notice-sheet="preview" className="sm:max-w-[640px]" onEscapeKeyDown={keepOpenWhileDropdownOpen(contentRef)}>
        <SheetHeader>
          <SheetTitle>{`Privacy notice — ${row?.title || ''}`}</SheetTitle>
          <SheetDescription className="font-mono text-xs">{previewSubtitle(row, shownLang)}</SheetDescription>
        </SheetHeader>
        {row && text && (
          <>
            <SheetBody className="flex flex-col gap-3">
              {/* One tab per language the notice has text in (§3.11). */}
              {languages.length > 1 && (
                <div data-language-tabs="" className="flex flex-wrap items-center gap-1.5">
                  <LanguageTabs items={languages.map((code) => ({ code }))}
                    value={shownLang} onChange={workflow.setPreviewLang} label="Read in" small />
                </div>
              )}
              {row.notice && <ListenBlock row={row} language={shownLang} workflow={workflow} />}
              <div
                data-notice-text=""
                lang={langAttributeOf(shownLang)}
                className="whitespace-pre-wrap break-words border border-border bg-card px-4 py-3 text-base text-foreground"
              >
                {shownText}
              </div>
              {/* §3.4 — where the notice stands, and the next step. */}
              {progress && (
                <NextStep progress={progress} onAction={workflow.runStep} workingKind={workflow.workingKind}
                  disabled={workflow.busy || workflow.saving || translating}
                  disabledTitle={translating ? WAIT_FOR_TRANSLATION : ''} />
              )}
            </SheetBody>
            <SheetFooter className="items-center justify-start">
              <Button type="button" variant="outline" size="sm" onClick={copyText}>
                <Copy aria-hidden="true" />
                Copy
              </Button>
              {row.editable && canWrite && (
                <Button type="button" variant="outline" size="sm" onClick={workflow.openEditorFromPreview}>
                  <PencilLine aria-hidden="true" />
                  Edit body
                </Button>
              )}
              {row.source === 'graph' && (
                <span className="text-sm text-muted-foreground">
                  From the analysis run — change it in the source system and re-run.
                </span>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

// Memoised (2026-12-08): the page re-renders on every key typed in the notice
// editor; with the same props this part has nothing new to draw, so it is skipped.
export const NoticePreviewSheet = React.memo(NoticePreviewSheetView);

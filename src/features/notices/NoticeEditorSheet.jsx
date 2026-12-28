import React, { useId, useRef } from 'react';
import { CircleCheck, Languages } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import {
  Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle
} from '@/components/primitives/sheet.jsx';
import { SCHEDULED_LANGUAGES } from '../../fixtures/languages.js';
import { LanguagePicker } from '../consent/LanguagePicker.jsx';
import { LanguageTabs } from '../consent/LanguageTabs.jsx';
import { TranslationProgress, translatedMessage } from '../consent/TranslationProgress.jsx';
import { canSelfPublish } from '../../lib/selfPublish.js';
import { GeneratedNoticeBar } from './GenerateNotices.jsx';
import { WAIT_FOR_TRANSLATION } from './useNoticeWorkflow.js';
import { blockerList, langAttributeOf } from './noticeRows.js';
import { keepOpenWhileDropdownOpen } from './inlineDropdown.js';

// Why Request approval is off (or what it will do), for its tooltip.
function requestApprovalTitle({ translating, blockers, dirty, approvalStatus, hasUnpublishedChanges }) {
  if (translating) return WAIT_FOR_TRANSLATION;
  if (blockers.length) return `Fix first: ${blockerList(blockers)}`;
  if (dirty) return 'Save the changes and send them for approval';
  if (approvalStatus === 'pending') return 'Already waiting for approval — edit the notice to ask again';
  if (!hasUnpublishedChanges) return 'Nothing has changed since it was published';
  if (approvalStatus === 'approved') return 'Already approved — edit the notice to ask again';
  return 'Nothing has changed since it was published';
}

/**
 * The body editor for a database notice (ui_spec.md §6): the languages it is
 * offered in and Translate, one tab per language, the text, the live S.5 and
 * S.6 checks, and a footer that says whether there are unsaved changes, with
 * Discard, Save draft and Request approval.
 */
export function NoticeEditorSheet({ row, me, canRequest, workflow }) {
  const textareaId = useId();
  const contentRef = useRef(null);
  const notice = row?.notice || null;
  const open = workflow.editorOpen && !!notice;
  const { bodies, offered, bodyLang, dirty, saving, busy, translating, noticeRun, editorBlockers } = workflow;
  const approvalStatus = notice?.approval?.status || 'none';
  const hasOtherLanguage = Object.keys(offered).some((code) => offered[code] && code !== 'en');
  const actionsDisabled = busy || saving || translating;

  return (
    <Sheet open={open} onOpenChange={workflow.setEditorOpen}>
      <SheetContent ref={contentRef} data-notice-sheet="editor" className="sm:max-w-[720px]" onEscapeKeyDown={keepOpenWhileDropdownOpen(contentRef)}>
        <SheetHeader>
          <SheetTitle>{row?.title || ''}</SheetTitle>
          <SheetDescription className="font-mono text-xs">
            {notice ? `${notice.code} · ${row.statusLabel} · v${notice.version}` : ''}
          </SheetDescription>
        </SheetHeader>
        {notice && (
          <>
            <SheetBody className="flex flex-col gap-3">
              {/* Made by Generate notices: say so, and offer the original back. */}
              <GeneratedNoticeBar notice={notice} dirty={dirty} onRestored={workflow.showRestored} />

              {/* The languages this notice is offered in (§3.11), and Translate. */}
              <div className="flex flex-wrap items-center gap-2">
                <LanguagePicker selected={offered} disabled={busy || translating} onChange={workflow.changeOffered} />
                <Button type="button" size="sm"
                  disabled={actionsDisabled || !hasOtherLanguage}
                  title={translating ? WAIT_FOR_TRANSLATION : ''}
                  onClick={() => workflow.translate(notice)}>
                  <Languages aria-hidden="true" />
                  Translate
                </Button>
              </div>
              {noticeRun && (
                <TranslationProgress run={noticeRun}
                  onRetry={() => workflow.retryFailedTranslations(notice)}
                  onHide={workflow.clearTranslationRun}
                  onSucceeded={(codes) => toast(translatedMessage(codes))} />
              )}

              <div className="flex flex-col gap-1.5">
                <div data-language-tabs="" className="flex flex-wrap items-center gap-1.5">
                  <LanguageTabs
                    items={SCHEDULED_LANGUAGES.filter((language) => offered[language.code]).map((language) => ({
                      code: language.code,
                      note: language.code !== 'en' && !(bodies[language.code] || '').trim() ? 'empty' : ''
                    }))}
                    value={bodyLang} onChange={workflow.setBodyLang} label="Editing" small />
                </div>
                <label htmlFor={textareaId} className="sr-only">Notice text</label>
                {/* The text being edited: a clear box that lights up while typing. */}
                <textarea
                  id={textareaId}
                  data-editing-box=""
                  rows={16}
                  lang={langAttributeOf(bodyLang)}
                  className="w-full resize-y border border-input bg-card px-3.5 py-3 text-base text-foreground placeholder:text-muted-foreground hover:border-primary/50 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  value={bodies[bodyLang] || ''}
                  placeholder={bodyLang === 'en'
                    ? 'English body — required'
                    : 'Empty — press Translate to fill it in from English, or write it here by hand.'}
                  onChange={(event) => workflow.changeBody(bodyLang, event.target.value)}
                />
              </div>

              {/* DPDP S.5 & S.6 — what still stops Request approval (lib/noticeLint.js). */}
              {editorBlockers.length > 0 ? (
                <div className="border border-critical/30 bg-critical-soft px-3 py-2 text-sm text-critical">
                  <p className="font-medium">To fix before approval:</p>
                  <ul className="m-0 list-disc pl-5">
                    {editorBlockers.map((blocker) => <li key={blocker.id}>{blocker.id} {blocker.label} — {blocker.why}</li>)}
                  </ul>
                </div>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-sm text-success">
                  <CircleCheck className="size-4" aria-hidden="true" />
                  All required checks pass (DPDP S.5 &amp; S.6).
                </p>
              )}
            </SheetBody>

            {/* The save bar: always here, so Save draft can say why it is off. */}
            <SheetFooter data-slot="save-bar" className="flex-wrap items-center justify-start gap-2">
              <p className="min-w-0 flex-1 text-sm text-foreground" role="status">
                {dirty && <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2 bg-warning" />Unsaved changes</span>}
              </p>
              {dirty && (
                <Button type="button" variant="ghost" size="sm" disabled={actionsDisabled} onClick={workflow.discardChanges}>
                  Discard
                </Button>
              )}
              <Button type="button" variant="outline" size="sm"
                disabled={actionsDisabled || !dirty}
                title={translating ? WAIT_FOR_TRANSLATION : ''}
                onClick={() => workflow.saveBodies(notice)}>
                {saving ? 'Saving…' : 'Save draft'}
              </Button>
              {/* Off while a request is pending or approved, or when nothing has
                  changed since publishing; any edit turns it back on (saving an
                  edit cancels the approval, so a new one is needed). */}
              {canRequest ? (
                <Button type="button" size="sm"
                  disabled={actionsDisabled || editorBlockers.length > 0 || !(dirty || (approvalStatus === 'none' && notice.has_unpublished_changes))}
                  title={requestApprovalTitle({
                    translating, blockers: editorBlockers, dirty, approvalStatus, hasUnpublishedChanges: notice.has_unpublished_changes
                  })}
                  onClick={() => workflow.requestApproval(notice)}>
                  Request approval
                </Button>
              ) : (
                // An Organization Admin or DPO does not ask: they approve and
                // publish their own change from the notice (2026-11-12).
                <p className="w-full text-xs text-muted-foreground">
                  {canSelfPublish(me)
                    ? 'After saving, use Approve & publish on the notice.'
                    : 'After saving, an App Admin or Support Agent sends it for approval; then you approve it.'}
                </p>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

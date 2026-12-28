import React, { useId } from 'react';
import { Eye, Volume2 } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { DetailPanel } from '@/components/layout/DetailPanel.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { PENDING_APPROVAL_LABEL } from '@/lib/statusTone.js';
import { TagList } from '@/components/display/TagList.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { Input } from '@/components/primitives/input.jsx';
import { Label } from '@/components/primitives/label.jsx';
import { TranslationProgress, translatedMessage } from '../consent/TranslationProgress.jsx';
import { PublishSteps, NextStep } from '../consent/PublishSteps.jsx';
import { DesignChecklist } from './DesignChecklist.jsx';
import { DetailSection } from './DetailSection.jsx';
import { WAIT_FOR_TRANSLATION } from './useNoticeWorkflow.js';
import { hasRetentionMismatch, isReadyToPublish, langAttributeOf, nativeOf, noticeSummary, reworkLines } from './noticeRows.js';

// The notice's state in the detail header, in the words the page has always used.
function stateBadgeOf(row) {
  if (row.notice?.approval?.status === 'pending') return { status: 'pending_approval', label: PENDING_APPROVAL_LABEL };
  if (isReadyToPublish(row.notice)) return { status: 'in_progress', label: 'Approved — ready to publish' };
  if (row.status === 'published') return { status: 'published', label: 'Published' };
  return { status: 'draft', label: 'Draft' };
}

function AudioLanguages({ codes }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Volume2 className="size-3.5" aria-hidden="true" />
      <span>
        Audio ·{' '}
        {codes.map((code, index) => (
          <React.Fragment key={code}>
            {index > 0 && ' / '}
            <span lang={langAttributeOf(code)}>{nativeOf(code)}</span>
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}

// Retention lives on the purpose record. When the notice's words no longer
// state it, say so and offer to bring the record in line.
function RetentionMismatch({ row, workflow }) {
  const inputId = useId();
  const draft = workflow.retentionDraft;
  return (
    <div className="flex flex-col gap-2 border border-warning/40 bg-warning-soft px-3 py-2.5">
      <p className="text-sm text-warning">
        The purpose record says “{row.retention}”, but this notice’s text doesn’t state that.
        One of them is out of date — the notice is what principals read; the purpose record is what
        the RoPA and retention scans use.
      </p>
      {row.purposeId && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex min-w-[240px] flex-1 flex-col gap-1">
            <Label htmlFor={inputId}>Purpose retention</Label>
            <Input
              id={inputId}
              className="h-8 bg-card"
              value={draft ?? row.retention}
              onChange={(event) => workflow.setRetentionDraft(event.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-card"
            disabled={workflow.busy || !(draft ?? '').trim()}
            onClick={() => workflow.updatePurposeRetention(row.purposeId)}
          >
            Update purpose record
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * A notice: where it stands, the way to going live with the next step, the
 * personal data it covers and its Sections 5 and 6 design checks.
 */
function NoticeDetailView({ row, workflow }) {
  const state = stateBadgeOf(row);
  const passing = row.checks.filter((check) => check.ok).length;
  const rework = reworkLines(row);
  const { progress, noticeRun, translating } = workflow;
  const stepDisabled = workflow.busy || workflow.saving || translating;

  return (
    <DetailPanel
      eyebrow={row.code ? `${row.code} · S.5 · S.6` : 'From the analysis graph · S.5'}
      title={row.title}
      meta={(
        <>
          <StatusBadge status={state.status} label={state.label} />
          {row.issues > 0
            ? <StatusBadge status="needs rework" label={`${row.issues} ${row.source === 'db' ? 'to fix' : 'issues'}`} />
            : <StatusBadge status="pass" label="All checks pass" />}
          {row.audioLangs.length > 0 && <AudioLanguages codes={row.audioLangs} />}
        </>
      )}
      actions={(
        // Every language, the audio and the full text are in the preview.
        <Button type="button" variant="outline" size="sm" onClick={workflow.openPreview}>
          <Eye aria-hidden="true" />
          Preview notice
        </Button>
      )}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty text-base text-muted-foreground">{noticeSummary(row)}</p>
          {hasRetentionMismatch(row) && <RetentionMismatch row={row} workflow={workflow} />}
        </div>

        {/* ① Write → ② Translate → ③ Approval → ④ Publish (2026-11-11). */}
        {progress && (
          <DetailSection title="On the way to going live">
            <PublishSteps steps={progress.steps} />
            {noticeRun && !workflow.previewOpen && !workflow.editorOpen && (
              <TranslationProgress
                run={noticeRun}
                onRetry={() => workflow.retryFailedTranslations(workflow.trackedNotice)}
                onHide={workflow.clearTranslationRun}
                onSucceeded={(codes) => toast(translatedMessage(codes))}
              />
            )}
            <NextStep
              progress={progress}
              onAction={workflow.runStep}
              workingKind={workflow.workingKind}
              disabled={stepDisabled}
              disabledTitle={translating ? WAIT_FOR_TRANSLATION : ''}
            />
          </DetailSection>
        )}

        <DetailSection title="Personal data covered">
          {row.pii.length > 0 ? (
            <TagList items={row.pii} max={12} />
          ) : (
            <p className="text-sm text-critical">
              {row.source === 'graph'
                ? `No consent in the analysis graph is linked to this notice (${row.consentsLinked} linked), so it covers no personal data yet.`
                : 'No personal data is recorded on this notice’s purpose.'}
            </p>
          )}
        </DetailSection>

        <DetailSection title={`Design checks${row.source === 'db' ? ' · DPDP S.5 & S.6' : ' (English)'} · ${passing}/${row.checks.length} passing`}>
          {row.source === 'db' && row.issues > 0 && (
            <p className="text-sm text-critical">
              {row.issues} must be fixed before it can be sent for approval or published.
            </p>
          )}
          <DesignChecklist items={row.checks} label="Design checks" />
        </DetailSection>

        {rework.length > 0 && (
          <DetailSection title="Recommended rework">
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-base text-foreground">
              {rework.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </DetailSection>
        )}
      </div>
    </DetailPanel>
  );
}

// Memoised (2026-12-08): the page re-renders on every key typed in the notice
// editor; with the same props this part has nothing new to draw, so it is skipped.
export const NoticeDetail = React.memo(NoticeDetailView);

import React from 'react';
import { Copy } from 'lucide-react';
import { toast } from '@/components/primitives/sonner.jsx';
import { Button } from '@/components/primitives/button.jsx';
import { StepRail } from '@/components/flows/StepRail.jsx';
import { TagList } from '@/components/display/TagList.jsx';
import { formatIdentifierLabel } from '@/lib/formatIdentifierLabel.js';
import { decodeDisplayText } from '@/lib/decodeDisplayText.js';
import { AudioPlayer } from './AudioPlayer.jsx';
import { sentenceCaseLabel } from './requestRows.js';

// The bodies of the request detail tabs (SCREEN_SPECS §4).

function SectionLabel({ children }) {
  return <h3 className="mb-2 text-balance text-sm font-medium text-muted-foreground">{children}</h3>;
}

/** Received → Verify identity → Locate data → Draft response → Responded. Read-only. */
function WorkflowSteps({ steps, currentStep }) {
  const railSteps = [];
  for (let index = 0; index < steps.length; index += 1) {
    let state = 'todo';
    if (index < currentStep) state = 'done';
    else if (index === currentStep) state = 'current';
    railSteps.push({ id: String(index), label: steps[index], state });
  }
  return <StepRail steps={railSteps} currentId={String(currentStep)} orientation="horizontal" />;
}

/** The person's own words, with an English version when they wrote in another language. */
function RequestMessage({ row }) {
  const { message, message_en: messageInEnglish, transcription, note } = row.request;
  const hasText = Boolean(message || messageInEnglish);
  // A transcription or a note further down already says what was asked.
  if (!hasText && (transcription || note)) return null;
  return (
    <section>
      <SectionLabel>What they asked for</SectionLabel>
      {message && (
        <p lang={row.languageCode} className="whitespace-pre-line text-pretty text-base text-foreground">{decodeDisplayText(message)}</p>
      )}
      {messageInEnglish && (
        <p lang="en" className={message ? 'mt-2 text-pretty text-sm text-muted-foreground' : 'text-pretty text-base text-foreground'}>
          <span className="font-medium">In English: </span>{decodeDisplayText(messageInEnglish)}
        </p>
      )}
      {!hasText && <p className="text-sm text-muted-foreground">No description was recorded with this request.</p>}
    </section>
  );
}

export function RequestTab({ row, steps }) {
  const { request } = row;
  return (
    <div className="flex flex-col gap-6">
      <RequestMessage row={row} />
      <section>
        <SectionLabel>Progress</SectionLabel>
        <WorkflowSteps steps={steps} currentStep={request.step || 0} />
      </section>
      <AudioPlayer audio={request.audio} languageCode={row.languageCode} />
      {request.transcription && (
        <section>
          <SectionLabel>{sentenceCaseLabel(request.transcription_label) || 'Transcription'}</SectionLabel>
          <p lang={row.languageCode} className="text-pretty text-base text-foreground">{decodeDisplayText(request.transcription)}</p>
        </section>
      )}
      {request.note && (
        <section>
          <SectionLabel>Note</SectionLabel>
          <p className="text-pretty text-sm text-foreground">{decodeDisplayText(request.note)}</p>
        </section>
      )}
    </div>
  );
}

/** "EmailLog; Order;\nUser" → ["EmailLog", "Order", "User"]. */
function splitStores(stores) {
  const names = [];
  for (const part of String(stores ?? '').split(/[;\n]/)) {
    if (part.trim()) names.push(part.trim());
  }
  return names;
}

function sharedWithText(shared) {
  return String(shared ?? '').replace(/^shared with:\s*/i, '');
}

export function LocatedTab({ request }) {
  const located = request.located || [];
  if (located.length === 0) {
    return <p className="text-sm text-muted-foreground">No personal data located for this request.</p>;
  }
  return (
    <>
      <p className="mb-4 text-pretty text-sm text-muted-foreground">
        From the lineage graph. Activity and data names are graph identifiers, so they stay in English.
      </p>
      <ul aria-label="Personal data located" className="border-t border-border">
        {located.map((activity, index) => (
          <li key={`${index}-${activity.activity}`} className="border-b border-border py-3">
            <p className="text-sm font-medium text-foreground">{formatIdentifierLabel(activity.activity)}</p>
            <p className="font-mono text-xs text-muted-foreground">{activity.activity}</p>
            <dl className="mt-2 grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Data items</dt>
              <dd><TagList items={activity.pii} max={8} /></dd>
              <dt className="text-muted-foreground">Data stores</dt>
              <dd><TagList items={splitStores(activity.stores)} mono max={8} format={(store) => store} /></dd>
              {activity.shared && (
                <>
                  <dt className="text-muted-foreground">Shared with</dt>
                  <dd className="break-words text-foreground">{sharedWithText(activity.shared)}</dd>
                </>
              )}
            </dl>
          </li>
        ))}
      </ul>
      {request.located_note && <p className="mt-3 text-sm text-muted-foreground">{request.located_note}</p>}
    </>
  );
}

async function copyDraft(draft) {
  // Same as before: copies what there is and confirms, even without a draft.
  try {
    await navigator.clipboard?.writeText?.(draft || '');
  } catch {
    /* the toast still confirms the action, as the old desk did */
  }
  toast('Draft copied');
}

export function ResponseTab({ row }) {
  const { request } = row;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <SectionLabel>{sentenceCaseLabel(request.draft_label) || 'Assisted response draft'}</SectionLabel>
          <Button variant="outline" size="sm" onClick={() => copyDraft(request.draft)}>
            <Copy aria-hidden="true" />Copy draft
          </Button>
        </div>
        {request.draft_note && <p className="mb-3 text-pretty text-sm text-muted-foreground">{request.draft_note}</p>}
        {request.draft ? (
          <div lang={row.languageCode} className="whitespace-pre-wrap break-words border border-border bg-muted p-4 text-sm text-foreground">
            {request.draft}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No draft yet.</p>
        )}
      </section>
      <AudioPlayer audio={request.response_audio} languageCode={row.languageCode} />
    </div>
  );
}

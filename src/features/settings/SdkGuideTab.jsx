import React, { useState } from 'react';
import { ChevronRight, UserCheck, HelpCircle, MousePointerClick, Database, Bell } from 'lucide-react';
import { SettingsSection } from '@/components/layout/SettingsLayout.jsx';
import { ToneBadge } from '@/components/display/ToneBadge.jsx';
import { cn } from '@/lib/utils.js';
import {
  BEFORE_YOU_START, ANSWER_STATUSES, ASKS_AGAIN, JAVASCRIPT_GUIDE, PHP_GUIDE
} from './sdkGuideSamples.js';
import { CodeBlock, InlineCode } from './CodeBlock.jsx';

// Settings → SDK guide. How a customer's developer adds consent to their own
// website with the JavaScript SDK (in the browser) or the PHP SDK (on the
// server): the set-up, what happens once the screen opens, common scenarios
// (a new user, a returning one, a withdrawal), and a reference of every call.
//
// The page is the same for everyone: it reads nothing from the logged-in
// tenant (no store, no requests). The samples use placeholders, and comments
// in the code explain what each one is. All the words live in sdkGuideSamples.js.

const GUIDES = [
  { id: 'javascript', label: 'JavaScript', guide: JAVASCRIPT_GUIDE },
  { id: 'php', label: 'PHP', guide: PHP_GUIDE }
];

// The page's sections, for the "On this page" links.
const SECTIONS = [
  { id: 'sdk-guide-setup', label: 'Set up' },
  { id: 'sdk-guide-flow', label: 'After the screen opens' },
  { id: 'sdk-guide-scenarios', label: 'Scenarios' },
  { id: 'sdk-guide-reference', label: 'Reference' },
  { id: 'sdk-guide-tips', label: 'Good to know' }
];

const FLOW_ICONS = {
  identify: UserCheck,
  decide: HelpCircle,
  answer: MousePointerClick,
  save: Database,
  notify: Bell
};

// The sample data names its tones ok / muted / bad; the badges use the design's tones.
const ANSWER_TONES = { ok: 'success', muted: 'neutral', bad: 'critical' };

export function SdkGuideTab() {
  const [guideId, setGuideId] = useState('javascript');
  const { guide } = GUIDES.find((candidate) => candidate.id === guideId);

  function jumpTo(sectionId) {
    // Not every browser (or test DOM) can scroll smoothly; any jump will do.
    document.getElementById(sectionId)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3">
        <div role="tablist" aria-label="SDK" className="flex h-9 items-end gap-4 border-b border-border">
          {GUIDES.map((candidate) => {
            const isActive = candidate.id === guideId;
            return (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setGuideId(candidate.id)}
                className={cn(
                  'relative inline-flex h-full items-end pb-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5',
                  isActive ? 'text-foreground after:bg-primary' : 'text-muted-foreground after:bg-transparent hover:text-foreground'
                )}
              >
                {candidate.label}
              </button>
            );
          })}
        </div>
        <p className="text-base text-muted-foreground">{guide.blurb}</p>
        <nav aria-label="On this page" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="text-muted-foreground">On this page:</span>
          {SECTIONS.map((section) => (
            <button key={section.id} type="button" onClick={() => jumpTo(section.id)}
              className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {section.label}
            </button>
          ))}
        </nav>
      </div>

      <div id="sdk-guide-setup" className="mt-8 scroll-mt-6">
        <SettingsSection title="Set up" description={`${guide.steps.length} steps`}>
          <BeforeYouStart />
          <ol className="flex flex-col gap-6">
            {guide.steps.map((step, index) => (
              <Step key={`${guideId}-${step.title}`} number={index + 1} step={step} />
            ))}
          </ol>
        </SettingsSection>
      </div>

      <div id="sdk-guide-flow" className="mt-10 scroll-mt-6">
        <SettingsSection title="What happens after the screen opens">
          <Flow stages={guide.flow} />
          <AnswerStatuses />
          <AsksAgain />
        </SettingsSection>
      </div>

      <div id="sdk-guide-scenarios" className="mt-10 scroll-mt-6">
        <SettingsSection title="Common scenarios" description="Click one to open it">
          <div className="flex flex-col gap-2">
            {guide.scenarios.map((scenario, index) => (
              <Scenario key={`${guideId}-${scenario.title}`} scenario={scenario} lang={scenario.lang} openAtStart={index === 0} />
            ))}
          </div>
        </SettingsSection>
      </div>

      <div id="sdk-guide-reference" className="mt-10 scroll-mt-6">
        <SettingsSection title="Reference" description="Every call your code can make">
          <dl className="divide-y divide-border border-y border-border">
            {guide.reference.map((entry) => (
              <div key={`${guideId}-${entry.name}`} className="grid gap-x-6 gap-y-1 py-3 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
                <dt className="min-w-0">
                  <InlineCode>{entry.name}</InlineCode>
                  <div className="mt-1 text-xs text-muted-foreground">returns <span className="font-mono">{entry.returns}</span></div>
                </dt>
                <dd className="m-0 text-sm text-muted-foreground"><RichText text={entry.text} /></dd>
              </div>
            ))}
          </dl>
        </SettingsSection>
      </div>

      <div id="sdk-guide-tips" className="mt-10 scroll-mt-6">
        <SettingsSection title="Good to know">
          <div className="flex flex-col gap-5">
            {guide.tips.map((tip) => (
              <div key={`${guideId}-${tip.title}`} className="flex flex-col gap-1.5">
                <div className="text-sm font-medium text-foreground">{tip.title}</div>
                <div className="text-sm text-muted-foreground"><RichText text={tip.text} /></div>
                {tip.code && <CodeBlock code={tip.code} lang={tip.lang} />}
              </div>
            ))}
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}

// The things to get from the consent manager admin first. They match the
// placeholders used in every sample.
function BeforeYouStart() {
  return (
    <div className="border border-border bg-muted/50 px-4 py-3">
      <div className="mb-1 text-sm font-medium text-foreground">Before you start, get these from your consent manager admin:</div>
      <ul className="list-disc space-y-0.5 pl-5 text-sm text-foreground">
        {BEFORE_YOU_START.map((item) => (
          <li key={item.what}>
            {item.what}. In the code below it appears as <InlineCode>{item.example}</InlineCode>.
          </li>
        ))}
      </ul>
    </div>
  );
}

// The structure (li > number + div > title div) is what the guide's tests read.
function Step({ number, step }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center border border-border bg-muted font-mono text-xs text-foreground">
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="text-base font-medium text-foreground">{step.title}</div>
        <div className="text-sm text-muted-foreground"><RichText text={step.text} /></div>
        <CodeBlock code={step.code} lang={step.lang} className="mt-1" />
      </div>
    </li>
  );
}

// The journey from "who is this" to an answer the host's code can use, as a
// vertical line of stages.
function Flow({ stages }) {
  return (
    <div>
      {stages.map((stage, index) => {
        const Icon = FLOW_ICONS[stage.icon] || HelpCircle;
        const last = index === stages.length - 1;
        return (
          <div key={stage.title} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className="flex size-8 shrink-0 items-center justify-center border border-border bg-muted text-muted-foreground">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {!last && <span className="my-1 w-px flex-1 bg-border" aria-hidden="true" />}
            </div>
            <div className={cn('min-w-0 pt-1', !last && 'pb-4')}>
              <div className="text-sm font-medium text-foreground">{stage.title}</div>
              <div className="text-sm text-muted-foreground"><RichText text={stage.text} /></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AnswerStatuses() {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-medium text-foreground">What each answer means</div>
      <div className="grid gap-3 md:grid-cols-3">
        {ANSWER_STATUSES.map((entry) => (
          <div key={entry.status} className="flex flex-col items-start gap-1.5 border border-border p-3">
            <ToneBadge tone={ANSWER_TONES[entry.tone] || 'neutral'} label={entry.status} className="font-mono" />
            <div className="text-sm text-muted-foreground">{entry.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AsksAgain() {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm font-medium text-foreground">When a screen opens again</div>
      <div className="text-sm text-muted-foreground">A user who has answered a screen is asked again only when:</div>
      <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
        {ASKS_AGAIN.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>
    </div>
  );
}

// One scenario, folded away until clicked so the list stays scannable.
function Scenario({ scenario, lang, openAtStart }) {
  return (
    <details className="group border border-border" open={openAtStart}>
      <summary className="state-layer flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden="true" />
        {scenario.title}
      </summary>
      <div className="flex flex-col gap-2 px-4 pb-4">
        <div className="text-sm text-muted-foreground"><RichText text={scenario.text} /></div>
        <CodeBlock code={scenario.code} lang={lang} />
      </div>
    </details>
  );
}

// Text with `inline code` marked by backticks.
function RichText({ text }) {
  const parts = String(text || '').split('`');
  return parts.map((part, index) => (index % 2 === 1
    // eslint-disable-next-line react/no-array-index-key
    ? <InlineCode key={index}>{part}</InlineCode>
    // eslint-disable-next-line react/no-array-index-key
    : <React.Fragment key={index}>{part}</React.Fragment>));
}

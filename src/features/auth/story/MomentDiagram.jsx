import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, Database, PhoneIncoming, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/primitives/badge.jsx';
import { StatusBadge } from '@/components/display/StatusBadge.jsx';
import { prefersReducedMotion } from '@/components/theme/ThemeProvider.jsx';
import { DPDP_MOMENT, MOMENT_STEP_MS } from '@/content/login.js';
import { cn } from '@/lib/utils.js';

// "A DPDP moment" (docs/DESIGN.md §9.1): one data-access request told in four
// steps, drawn from the same pieces the app uses (a DSAR row, a transcript,
// lineage nodes, a status badge). It advances every 4s, pauses while the
// pointer or focus is inside, and stands still under reduced motion; the step
// buttons work in every case.

const { caller, lineage, steps } = DPDP_MOMENT;

// What the DSAR row shows at each step: its status and how far into the
// 90-day window the request is.
const ROW_BY_STEP = {
  ask: { status: 'new', day: 1 },
  verify: { status: 'in_progress', day: 1 },
  find: { status: 'in_progress', day: 4 },
  respond: { status: 'responded', day: DPDP_MOMENT.respondedOnDay }
};

// The step's fragment fades in and rises 4px: a state change, under 250ms
// (DESIGN.md §7). Kept with the component, like the welcome moment's keyframes.
const MOMENT_CSS = '@keyframes moment-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }';
const FRAGMENT_ANIMATION = 'moment-in 200ms var(--ease-standard) both';

/** The request as a row of the DSAR desk table, with its header. */
function DsarRow({ stepId }) {
  const row = ROW_BY_STEP[stepId];
  return (
    <div className="border border-border text-sm" data-part="dsar-row">
      <div className="grid grid-cols-[120px_minmax(0,1fr)_110px_128px_76px] gap-3 border-b border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground">
        <span>Request</span><span>Data principal</span><span>Type</span><span>Status</span><span className="text-right">Window</span>
      </div>
      <div className="grid grid-cols-[120px_minmax(0,1fr)_110px_128px_76px] items-center gap-3 px-3 py-2">
        <span className="font-mono text-xs text-foreground">{caller.requestId}</span>
        <span lang={caller.language} className="truncate text-foreground">{caller.name}</span>
        <span className="text-muted-foreground">{caller.requestType}</span>
        <span><StatusBadge status={row.status} /></span>
        <span className="text-right tabular-nums text-muted-foreground">Day {row.day} of {DPDP_MOMENT.windowDays}</span>
      </div>
    </div>
  );
}

function CallFragment() {
  return (
    <div className="flex h-full flex-col justify-center gap-2">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <PhoneIncoming className="size-3.5" aria-hidden="true" />
        Incoming call · Hindi
      </span>
      <p lang={caller.language} className="text-lg text-foreground">“{caller.transcript}”</p>
    </div>
  );
}

function TranscriptFragment() {
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <dl className="grid gap-2 border-l border-border pl-3">
        <div>
          <dt className="text-xs text-muted-foreground">Transcript · हिन्दी</dt>
          <dd lang={caller.language} className="text-sm text-foreground">{caller.transcript}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Translation</dt>
          <dd className="text-sm text-foreground">{caller.translation}</dd>
        </div>
      </dl>
      <span className="flex items-center gap-1.5 text-sm text-success">
        <ShieldCheck className="size-4" aria-hidden="true" />
        Identity verified
      </span>
    </div>
  );
}

/** Her record on the left, joined by 1px lines to the three systems that hold her data. */
function LineageFragment() {
  return (
    <div className="grid h-full grid-cols-[150px_56px_minmax(0,1fr)] items-center">
      <div className="border border-input bg-card px-2.5 py-1.5">
        <div className="text-xs text-muted-foreground">Data principal</div>
        <div lang={caller.language} className="text-sm text-foreground">{caller.name}</div>
      </div>
      {/* Three connectors fanning out from the middle of the principal node. */}
      <svg aria-hidden="true" viewBox="0 0 56 104" preserveAspectRatio="none" className="h-full w-full text-input">
        <path d="M0 52 H28 V16 H56 M28 52 H56 M28 52 V88 H56" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <ul className="grid gap-2">
        {lineage.map((node) => (
          <li key={node.system} className="flex items-center gap-2 border border-input bg-card px-2.5 py-1">
            <Database className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="font-mono text-xs text-foreground">{node.system}</span>
            <span className="truncate text-xs text-muted-foreground">{node.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The answer sent, and where day 6 sits in the 90-day window. */
function ResponseFragment() {
  const share = (DPDP_MOMENT.respondedOnDay / DPDP_MOMENT.windowDays) * 100;
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <span className="flex items-center gap-1.5 text-sm text-foreground">
        <CircleCheck className="size-4 text-success" aria-hidden="true" />
        Access summary sent in Hindi · {lineage.length} systems
      </span>
      <div>
        <div className="relative h-1.5 bg-muted" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 bg-success" style={{ width: `${share}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
          <span>Responded on day {DPDP_MOMENT.respondedOnDay}</span>
          <span>Day {DPDP_MOMENT.windowDays}</span>
        </div>
      </div>
    </div>
  );
}

const FRAGMENT_BY_STEP = {
  ask: CallFragment,
  verify: TranscriptFragment,
  find: LineageFragment,
  respond: ResponseFragment
};

export function MomentDiagram() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion] = useState(() => prefersReducedMotion());
  const [tabHidden, setTabHidden] = useState(() => document.hidden);
  const containerRef = useRef(null);

  // A tab in the background does not play the story to nobody.
  useEffect(() => {
    const onVisibilityChange = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const paused = hovered || focused || reducedMotion || tabHidden;

  // One timer per step: it restarts whenever the step changes (by the timer
  // or by a click) and stops while paused.
  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(() => {
      setActiveIndex((index) => (index + 1) % steps.length);
    }, MOMENT_STEP_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, paused]);

  function onBlur(event) {
    // Still paused while focus moves between the step buttons.
    if (containerRef.current && containerRef.current.contains(event.relatedTarget)) return;
    setFocused(false);
  }

  const activeStep = steps[activeIndex];
  const Fragment = FRAGMENT_BY_STEP[activeStep.id];

  return (
    <section
      ref={containerRef}
      aria-labelledby="moment-title"
      className="border border-border bg-card"
      data-testid="dpdp-moment"
      data-step={activeStep.id}
      data-paused={paused ? 'true' : 'false'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      <style>{MOMENT_CSS}</style>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h3 id="moment-title" className="text-lg font-semibold text-foreground">{DPDP_MOMENT.title}</h3>
        <Badge variant="outline">{DPDP_MOMENT.label}</Badge>
      </div>

      <ol className="grid grid-cols-4 border-b border-border">
        {steps.map((step, index) => {
          const active = index === activeIndex;
          return (
            <li key={step.id} className={cn(index > 0 && 'border-l border-border')}>
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'state-layer relative flex h-9 w-full items-center gap-2 px-4 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  active ? 'font-medium text-foreground' : 'text-muted-foreground'
                )}
              >
                <span className="font-mono text-xs">{index + 1}</span>
                {step.label}
                {/* The current step's underline. */}
                {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground" />}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-3 p-4">
        <DsarRow stepId={activeStep.id} />
        {/* Not a live region: the story advances on its own and must not talk over the form. */}
        <div
          key={activeStep.id}
          className="grid gap-3"
          style={reducedMotion ? undefined : { animation: FRAGMENT_ANIMATION }}
          data-part="fragment"
        >
          <p className="text-sm text-muted-foreground">{activeStep.text}</p>
          <div className="h-[104px]">
            <Fragment />
          </div>
        </div>
      </div>
    </section>
  );
}

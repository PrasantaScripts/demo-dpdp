import React from 'react';
import { Badge } from '@/components/primitives/badge.jsx';
import { MODULES } from '@/config/modules.js';
import { isModuleEnabled } from '@/config/deploymentConfig.js';
import { DPDP_ESSENTIALS, GETTING_STARTED, STORY_HEADLINE, STORY_VALUE_LINE } from '@/content/login.js';
import { GridSurface } from './GridSurface.jsx';
import { MomentDiagram } from './MomentDiagram.jsx';

// The left side of the sign-in page at ≥ 1024px (docs/DESIGN.md §9.1): what
// the product does, told with static content and real UI fragments. Loaded
// lazily by LoginPage. Nothing here comes from the API.

function SectionTitle({ children }) {
  return <h3 className="text-lg font-semibold text-foreground">{children}</h3>;
}

/** The eight modules, two columns, each with its sidebar icon and one line. */
function WhatsInside() {
  return (
    <section aria-labelledby="story-modules">
      <SectionTitle><span id="story-modules">What’s inside</span></SectionTitle>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
        {MODULES.map((module) => {
          const Icon = module.icon;
          const enabled = isModuleEnabled(module.id);
          return (
            <li key={module.id} className="flex min-w-0 gap-2.5">
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-medium text-foreground">{module.label}</span>
                  {!enabled && <Badge variant="outline">Available on request</Badge>}
                </div>
                <p className="mt-0.5 text-pretty text-xs text-muted-foreground">{module.summary}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Five steps left to right; the step markers are the only orange in the panel. */
function GettingStarted() {
  return (
    <section aria-labelledby="story-start">
      <SectionTitle><span id="story-start">Getting started</span></SectionTitle>
      <ol className="mt-3 grid grid-cols-5">
        {GETTING_STARTED.map((step, index) => (
          <li key={step} className="relative pr-3">
            {/* The line joining this marker to the next one. */}
            {index < GETTING_STARTED.length - 1 && (
              <span aria-hidden="true" className="absolute left-7 right-2 top-2.5 h-px bg-input" />
            )}
            <span className="relative grid size-5 place-items-center bg-primary font-mono text-xs font-medium text-primary-foreground">
              {index + 1}
            </span>
            <span className="mt-2 block text-sm text-foreground">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Five duties, each with its clause in the trailing column (the product's signature). */
function DpdpEssentials() {
  return (
    <section aria-labelledby="story-essentials">
      <SectionTitle><span id="story-essentials">DPDP essentials</span></SectionTitle>
      <dl className="mt-3 divide-y divide-border border border-border bg-card">
        {DPDP_ESSENTIALS.map((item) => (
          <div key={item.topic} className="grid grid-cols-[120px_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2">
            <dt className="text-sm font-medium text-foreground">{item.topic}</dt>
            <dd className="text-sm text-muted-foreground">{item.line}</dd>
            <dd className="font-mono text-xs text-muted-foreground">{item.clause}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function LoginStory() {
  return (
    <aside aria-label="About DPDP Service Desk" className="relative min-h-0 overflow-y-auto bg-muted" data-testid="login-story">
      <div className="relative min-h-full">
        <GridSurface />
        <div className="relative mx-auto grid max-w-[760px] gap-8 px-12 py-12">
          <header>
            <h2 className="text-display font-semibold text-foreground">{STORY_HEADLINE}</h2>
            <p className="mt-2 text-lg text-muted-foreground">{STORY_VALUE_LINE}</p>
          </header>
          <MomentDiagram />
          <WhatsInside />
          <GettingStarted />
          <DpdpEssentials />
        </div>
      </div>
    </aside>
  );
}

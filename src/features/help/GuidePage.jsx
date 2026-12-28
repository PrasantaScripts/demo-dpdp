import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/primitives/button.jsx';
import { EmptyState } from '@/components/display/EmptyState.jsx';
import { MODULES } from '@/config/modules.js';
import { guideById } from '@/content/help/guides.js';
import { ClauseLink, HelpBlock, HelpPageTitle } from './helpUi.jsx';

/** Where the guide's work happens: the module page, or Settings. */
function guideDestination(guide) {
  if (guide.moduleId === 'settings') return { path: '/settings', label: 'Open Settings' };
  const module = MODULES.find((candidate) => candidate.id === guide.moduleId);
  return module ? { path: module.path, label: `Open ${module.label}` } : null;
}

export function GuidePage() {
  const { guideId } = useParams();
  const guide = guideById(guideId);

  if (!guide) {
    return (
      <EmptyState
        variant="no-results"
        title="There is no guide here"
        description="It may have moved. Pick a guide from the list on the left, or search help."
        action={{ label: 'Search help', href: '/help' }}
      />
    );
  }

  const destination = guideDestination(guide);
  return (
    <article className="max-w-[720px]" aria-labelledby="guide-title">
      <HelpPageTitle title={<span id="guide-title">{guide.title}</span>} description={guide.summary}>
        {guide.clauses.length > 0 && (
          <ul className="mt-2 flex flex-wrap items-center gap-2" aria-label="DPDP clauses involved">
            {guide.clauses.map((clause) => <li key={clause}><ClauseLink clause={clause} /></li>)}
          </ul>
        )}
      </HelpPageTitle>

      {guide.sections.map((section) => (
        <HelpBlock key={section.heading} title={section.heading}>
          {(section.paragraphs || []).map((paragraph) => (
            <p key={paragraph} className="mb-3 max-w-[68ch] text-pretty text-base text-foreground last:mb-0">{paragraph}</p>
          ))}
          {section.steps && (
            <ol className="grid max-w-[68ch] list-decimal gap-2 pl-5 text-base text-foreground marker:text-muted-foreground">
              {section.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
            </ol>
          )}
        </HelpBlock>
      ))}

      {destination && (
        <div className="mt-10 border-t border-border pt-4">
          <Button asChild variant="outline">
            <Link to={destination.path}>{destination.label}<ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>
      )}
    </article>
  );
}

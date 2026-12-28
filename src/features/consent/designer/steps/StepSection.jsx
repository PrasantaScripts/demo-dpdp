import React from 'react';
import { cn } from '@/lib/utils';
import { TermHint } from '../TermHint.jsx';

/**
 * A titled part of a designer step: a 14px title (with an optional "?" term
 * hint), one line of help, then the content.
 */
export function StepSection({ title, term, description, children, className, ...props }) {
  return (
    <section className={cn('flex flex-col gap-3', className)} {...props}>
      <div>
        <h4 className="flex items-center gap-1 text-base font-medium text-foreground">
          {title}
          {term && <TermHint term={term} label={title.toLowerCase()} />}
        </h4>
        {description && <p className="mt-0.5 text-pretty text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** The step's own heading and introduction. */
export function StepIntro({ title, children }) {
  return (
    <div className="mb-6">
      <h3 className="text-balance text-lg font-semibold text-foreground">{title}</h3>
      {children && <p className="mt-1 max-w-[640px] text-pretty text-base text-muted-foreground">{children}</p>}
    </div>
  );
}
